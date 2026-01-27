import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Parse request body with error handling
    let requestBody
    try {
      requestBody = await request.json()
    } catch (parseError: any) {
      console.error('Failed to parse request body:', parseError)
      return NextResponse.json(
        { error: 'Invalid request body. Expected JSON.' },
        { status: 400 }
      )
    }

    const { userId, name } = requestBody

    if (!userId || !name) {
      return NextResponse.json(
        { error: 'User ID and name are required' },
        { status: 400 }
      )
    }

    // Validate userId is a valid UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID format' },
        { status: 400 }
      )
    }

    // First, check if profile already exists (created by trigger)
    let profile
    const { data: existingProfile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (existingProfile) {
      // Profile already exists (created by trigger), just update name if needed
      if (existingProfile.name !== name.trim()) {
        const { data: updatedProfile } = await supabase
          .from('user_profiles')
          .update({ name: name.trim() })
          .eq('id', userId)
          .select()
          .single()
        
        return NextResponse.json(
          { message: 'Profile already exists, name updated', data: updatedProfile || existingProfile },
          { status: 200 }
        )
      }
      
      return NextResponse.json(
        { message: 'Profile already exists', data: existingProfile },
        { status: 200 }
      )
    }

    // Profile doesn't exist yet - wait for trigger, then try to create if needed
    // Wait a bit for the trigger to run (it runs in the same transaction as user creation)
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Check again if trigger created it
    const { data: triggerProfile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (triggerProfile) {
      return NextResponse.json(
        { message: 'Profile created by trigger', data: triggerProfile },
        { status: 201 }
      )
    }

    // Trigger didn't create it (or user not committed yet), try to create via RPC
    // Use the SECURITY DEFINER function to bypass RLS
    let rpcError
    
    try {
      const { data, error } = await supabase.rpc('create_user_profile', {
        p_user_id: userId,
        p_user_role: 'student',
        p_user_name: name.trim(),
      })

      if (error) {
        rpcError = error
        throw error
      }

      // RPC returns a TABLE, which comes back as an array
      // Handle both array and single object responses
      if (Array.isArray(data)) {
        profile = data.length > 0 ? data[0] : null
      } else if (data && typeof data === 'object') {
        profile = data
      } else {
        profile = null
      }

      if (!profile) {
        // Try to check if profile already exists
        const { data: existingProfile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', userId)
          .single()
        
        if (existingProfile) {
          return NextResponse.json(
            { error: 'User profile already exists', data: existingProfile },
            { status: 409 }
          )
        }
        
        throw new Error('Profile creation returned no data')
      }
    } catch (error: any) {
      console.error('RPC error:', error)
      
      // If RPC function doesn't exist, try direct insert as fallback
      if (error.message && (
        error.message.includes('function') && error.message.includes('does not exist') ||
        error.message.includes('permission denied') ||
        error.code === '42883' // function does not exist
      )) {
        console.warn('RPC function not available, attempting direct insert...')
        
        // Fallback: Try direct insert (will fail if RLS blocks it, but worth trying)
        const { data: insertData, error: insertError } = await supabase
          .from('user_profiles')
          .insert({
            id: userId,
            role: 'student',
            name: name.trim(),
          })
          .select()
          .single()

        if (insertError) {
          // Check if it's a duplicate
          if (insertError.message.includes('duplicate key') || 
              insertError.message.includes('already exists') ||
              insertError.code === '23505') {
            // Try to fetch existing profile
            const { data: existingProfile } = await supabase
              .from('user_profiles')
              .select('*')
              .eq('id', userId)
              .single()
            
            if (existingProfile) {
              return NextResponse.json(
                { error: 'User profile already exists', data: existingProfile },
                { status: 409 }
              )
            }
          }
          
          return NextResponse.json(
            { 
              error: 'Failed to create profile. RPC function may not be available.',
              details: insertError.message,
              suggestion: 'Please ensure migration 003_add_create_user_profile_function.sql has been run.'
            },
            { status: 500 }
          )
        }
        
        profile = insertData
      } else {
        // Handle other RPC errors
        if (rpcError) {
          if (rpcError.message.includes('duplicate key') || 
              rpcError.message.includes('already exists') ||
              rpcError.message.includes('violates unique constraint') ||
              rpcError.code === '23505') {
            // Try to fetch existing profile
            const { data: existingProfile } = await supabase
              .from('user_profiles')
              .select('*')
              .eq('id', userId)
              .single()
            
            if (existingProfile) {
              return NextResponse.json(
                { error: 'User profile already exists', data: existingProfile },
                { status: 409 }
              )
            }
            
            return NextResponse.json(
              { error: 'User profile already exists' },
              { status: 409 }
            )
          }
          
          if (rpcError.message.includes('foreign key') || 
              rpcError.message.includes('violates foreign key constraint') ||
              rpcError.code === '23503') {
            // Foreign key error means user doesn't exist yet in auth.users
            // The trigger will create the profile once the user transaction commits
            // Just wait and keep checking - don't try to create it
            console.log('Foreign key error - user not committed yet. Waiting for trigger to create profile...')
            
            // Wait and check if trigger created it (up to 5 seconds)
            let retries = 0
            const maxRetries = 10
            let profileFound = false
            
            while (retries < maxRetries && !profileFound) {
              const waitTime = retries === 0 ? 500 : 500 // Check every 500ms
              await new Promise(resolve => setTimeout(resolve, waitTime))
              
              // Check if profile was created by trigger
              const { data: existingProfile, error: checkError } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('id', userId)
                .single()
              
              if (existingProfile && !checkError) {
                // Profile was created by trigger, return success
                profileFound = true
                return NextResponse.json(
                  { message: 'Profile created successfully by trigger', data: existingProfile },
                  { status: 201 }
                )
              }
              
              retries++
            }
            
            // If still no profile after waiting, the user might not exist or trigger failed
            // Return a helpful error message
            return NextResponse.json(
              { 
                error: 'User profile could not be created. The user may not exist yet or the trigger may have failed.',
                suggestion: 'Please wait a few seconds and try signing in. The profile should be created automatically.'
              },
              { status: 400 }
            )
          }
        }
        
        return NextResponse.json(
          { 
            error: error.message || 'Failed to create user profile',
            details: error.details || rpcError?.details || null,
            code: error.code || rpcError?.code || null
          },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({ message: 'Profile created successfully', data: profile }, { status: 201 })
  } catch (error: any) {
    console.error('Unexpected error in signup route:', error)
    return NextResponse.json(
      { 
        error: error.message || 'Failed to create profile',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
      },
      { status: 500 }
    )
  }
}

