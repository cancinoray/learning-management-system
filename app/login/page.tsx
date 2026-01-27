'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  
  // Initialize Supabase client once using useMemo
  const supabase = useMemo(() => {
    try {
      return createClient()
    } catch (err: any) {
      return null
    }
  }, [])

  // Check for config error from URL params on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      const configError = searchParams.get('error') === 'config'
      if (configError) {
        setError('Please configure your Supabase credentials in .env.local file. See README.md for instructions.')
      }
    }
  }, [])

  // If client creation failed, show error and disable form
  if (!supabase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-2xl font-bold mb-2 text-center">Configuration Error</h1>
          <p className="text-red-600 mb-4">
            Please configure your Supabase credentials in .env.local file.
          </p>
          <p className="text-sm text-gray-600">
            See SETUP_QUICKSTART.md or SUPABASE_SETUP.md for instructions.
          </p>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (isSignUp) {
        // Sign up flow
        if (!name.trim()) {
          setError('Name is required')
          setLoading(false)
          return
        }

        // Check if email is already registered
        try {
          // Try to reset password for this email - if email exists, it won't error
          // If email doesn't exist, it will error
          const { error: checkError } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/login`,
          })

          // If no error, email might exist (but reset was sent)
          // Better approach: Try signup and handle the error
        } catch (err) {
          // Ignore check errors, will handle during signup
        }

        // Proceed with signup - Supabase will tell us if email exists
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: undefined, // Disable email confirmation redirect
            data: {
              name: name.trim(),
            },
          },
        })

        if (error) {
          // Handle specific signup errors
          if (
            error.message.includes('already registered') || 
            error.message.includes('User already registered') ||
            error.message.includes('already exists')
          ) {
            setError('This email is already registered. Please sign in instead.')
            setLoading(false)
            return
          }
          if (error.message.includes('Password')) {
            throw new Error('Password does not meet requirements. Please use a stronger password.')
          }
          throw error
        }

        if (!data.user) {
          throw new Error('Failed to create account. Please try again.')
        }

        // Email confirmation is disabled, so user should be signed in immediately
        // Wait for the trigger to create the profile automatically
        // The trigger on_auth_user_created should create the profile
        // Be patient - the trigger runs in the same transaction as user creation
        let profileExists = false
        let retries = 0
        const maxRetries = 12 // Check up to 12 times over ~6 seconds
        
        while (retries < maxRetries && !profileExists) {
          // Wait before checking (except first check)
          if (retries > 0) {
            await new Promise(resolve => setTimeout(resolve, 500)) // Check every 500ms
          }
          
          const { data: profileData, error: profileError } = await supabase
            .from('user_profiles')
            .select('id, role, name')
            .eq('id', data.user.id)
            .single()

          if (profileData && !profileError) {
            profileExists = true
            // Update name if it was provided and different
            if (profileData.name !== name.trim()) {
              await supabase
                .from('user_profiles')
                .update({ name: name.trim() })
                .eq('id', data.user.id)
            }
            break
          }
          
          retries++
        }

        // Only call API if profile doesn't exist after all retries (trigger didn't create it)
        // This should rarely happen - the trigger should handle it
        if (!profileExists) {
          console.log('Profile not found after waiting for trigger, calling API route as fallback...')
          try {
            const response = await fetch('/api/auth/signup', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                userId: data.user.id,
                name: name.trim(),
              }),
            })

            if (!response.ok) {
              const errorData = await response.json()
              // If profile already exists (created by trigger in the meantime), that's okay
              if (response.status !== 409 && response.status !== 200) {
                // Final check - maybe profile exists now
                const { data: finalCheck } = await supabase
                  .from('user_profiles')
                  .select('id, role, name')
                  .eq('id', data.user.id)
                  .single()
                
                if (finalCheck) {
                  // Profile exists now, continue
                  profileExists = true
                } else {
                  // Still no profile - throw error
                  throw new Error(errorData.error || 'Failed to create profile. Please try again.')
                }
              }
            } else {
              // API route succeeded
              profileExists = true
            }
          } catch (apiError: any) {
            // If API call fails, check one more time if profile exists
            const { data: lastCheck } = await supabase
              .from('user_profiles')
              .select('id, role, name')
              .eq('id', data.user.id)
              .single()
            
            if (!lastCheck) {
              throw apiError
            }
            profileExists = true
          }
        }

        // If no confirmation needed, sign in automatically
        if (data.session) {
          // User is already signed in, get profile and redirect
          const { data: profile, error: profileError } = await supabase
            .from('user_profiles')
            .select('role')
            .eq('id', data.user.id)
            .single()

          if (profileError || !profile) {
            throw new Error('Failed to load user profile. Please try signing in manually.')
          }

          // Wait a moment for session to be fully established
          await new Promise(resolve => setTimeout(resolve, 500))
          
          if (profile.role === 'admin') {
            window.location.href = '/admin'
          } else {
            window.location.href = '/student'
          }
          return
        }

        // Fallback: try to sign in
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInError) {
          throw signInError
        }

        if (!signInData.user) {
          throw new Error('Failed to sign in. Please try again.')
        }

        // Get user profile to determine redirect
        const { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('role')
          .eq('id', signInData.user.id)
          .single()

        if (profileError || !profile) {
          // User doesn't have a profile, prompt them to register
          await supabase.auth.signOut() // Sign out since they don't have a profile
          setError('Account not found. Please sign up to create an account.')
          setIsSignUp(true) // Switch to sign up form
          setLoading(false)
          return
        }

        // Wait a moment for session to be fully established
        await new Promise(resolve => setTimeout(resolve, 500))
        
        if (profile.role === 'admin') {
          window.location.href = '/admin'
        } else {
          window.location.href = '/student'
        }
      } else {
        // Sign in flow - use API route for consistency
        const response = await fetch('/api/auth/signin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
          }),
        })

        const responseData = await response.json()

        if (!response.ok) {
          // Handle specific error messages from API
          if (responseData.code === 'PROFILE_NOT_FOUND') {
            // User doesn't have a profile, prompt them to register
            setError(responseData.error || 'Account not found. Please sign up to create an account.')
            setIsSignUp(true) // Switch to sign up form
            setLoading(false)
            return
          }
          throw new Error(responseData.error || 'Failed to sign in')
        }

        // Sign in was successful, wait a moment for session to be set, then redirect
        // Use window.location for a hard redirect to ensure session is picked up
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // Verify we have a session before redirecting
        const { data: { session: verifySession } } = await supabase.auth.getSession()
        if (!verifySession) {
          throw new Error('Session not created. Please try again.')
        }

        // Redirect based on role
        const userRole = responseData.user?.role
        if (userRole === 'admin') {
          window.location.href = '/admin'
        } else {
          window.location.href = '/student'
        }
      }
    } catch (err: any) {
      // Provide user-friendly error messages
      let errorMessage = err.message || `Failed to ${isSignUp ? 'sign up' : 'sign in'}`
      
      // Map common errors to user-friendly messages
      if (errorMessage.includes('Invalid login credentials') || errorMessage.includes('Invalid email or password')) {
        errorMessage = 'Invalid email or password. Please check your credentials and try again.'
      } else if (errorMessage.includes('Email not confirmed')) {
        errorMessage = 'Please confirm your email address before signing in. Check your inbox for the confirmation link.'
      } else if (errorMessage.includes('User already registered')) {
        errorMessage = 'An account with this email already exists. Please sign in instead.'
      } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        errorMessage = 'Network error. Please check your connection and try again.'
      }
      
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold mb-2 text-center">Learning Management System</h1>
        <h2 className="text-xl mb-6 text-center text-gray-600">
          {isSignUp ? 'Sign Up' : 'Sign In'}
        </h2>
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded border border-red-300">
            <p className="font-medium">Error</p>
            <p className="text-sm">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded border border-green-300">
            <p className="font-medium">Success</p>
            <p className="text-sm">{success}</p>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required={isSignUp}
                className="w-full px-3 py-2 border rounded-md"
                placeholder="Enter your name"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 border rounded-md"
              placeholder="Enter your email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border rounded-md"
              placeholder="Enter your password"
              minLength={6}
            />
            {isSignUp && (
              <p className="text-xs text-gray-500 mt-1">Password must be at least 6 characters</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading 
              ? (isSignUp ? 'Signing up...' : 'Signing in...') 
              : (isSignUp ? 'Sign Up' : 'Sign In')
            }
          </button>
        </form>
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp)
              setError('')
              setSuccess('')
              setName('')
            }}
            className="text-blue-600 hover:text-blue-800 text-sm"
          >
            {isSignUp 
              ? 'Already have an account? Sign In' 
              : "Don't have an account? Sign Up"
            }
          </button>
        </div>
      </div>
    </div>
  )
}

