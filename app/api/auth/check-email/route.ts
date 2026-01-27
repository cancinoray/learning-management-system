import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Check if user exists by trying to get user by email
    // Note: Supabase doesn't have a direct way to check email existence
    // We'll use a workaround by checking auth.users via a function
    // For now, we'll return that we can't check (will be handled by signup error)
    
    // Actually, we can try to sign in with a dummy password
    // If it says "Invalid login credentials", email might exist
    // If it says "Email not confirmed" or similar, email exists
    // This is not ideal but works
    
    // Better approach: Let signup handle it and show appropriate error
    // For now, return false (email check will happen during signup)
    return NextResponse.json({ exists: false })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to check email' },
      { status: 500 }
    )
  }
}

