# Fix Signup Issues - Step by Step Guide

This guide will help you fix signup and user profile creation issues in your Supabase setup.

## Quick Diagnosis

First, run the diagnostic script to identify the problem:

1. Go to your **Supabase Dashboard** → **SQL Editor**
2. Open the file: `supabase/diagnose_signup_issues.sql`
3. Copy and paste the entire contents into the SQL Editor
4. Click **Run** (or press Ctrl+Enter / Cmd+Enter)
5. Review the results to see what's missing

## Common Issues and Solutions

### Issue 1: Function Doesn't Exist

**Symptoms:**
- Error: "function create_user_profile does not exist"
- Error code: 42883

**Solution:**
Run migration `005_fix_signup_comprehensive.sql`:

1. Go to **Supabase Dashboard** → **SQL Editor**
2. Open: `supabase/migrations/005_fix_signup_comprehensive.sql`
3. Copy and paste the entire contents
4. Click **Run**
5. You should see "Success" message

### Issue 2: Function Exists But No Permissions

**Symptoms:**
- Error: "permission denied for function create_user_profile"
- Error code: 42501

**Solution:**
The migration `005_fix_signup_comprehensive.sql` includes permission grants. Run it to fix this.

### Issue 3: Users Created But No Profiles

**Symptoms:**
- Users can sign up in auth.users
- But no corresponding entry in user_profiles table
- Users can't sign in because profile is missing

**Solution:**
Run migration `005_fix_signup_comprehensive.sql` which will:
1. Create the trigger to auto-create profiles
2. Fix existing users without profiles

### Issue 4: Trigger Not Working

**Symptoms:**
- Function exists and has permissions
- But new signups don't create profiles automatically

**Solution:**
The migration `005_fix_signup_comprehensive.sql` creates/updates the trigger. Run it.

## Step-by-Step Fix

### Step 1: Run the Comprehensive Migration

1. **Open Supabase Dashboard** → **SQL Editor**
2. **Open the file**: `supabase/migrations/005_fix_signup_comprehensive.sql`
3. **Copy the entire contents** and paste into SQL Editor
4. **Click Run** (or Ctrl+Enter / Cmd+Enter)
5. **Check the output** - you should see NOTICE messages showing:
   - ✅ Function exists: true
   - ✅ Trigger exists: true
   - ✅ Users without profiles: 0 (or a number if it fixed some)

### Step 2: Verify the Fix

Run the diagnostic script again:

1. **Open**: `supabase/diagnose_signup_issues.sql`
2. **Copy and paste** into SQL Editor
3. **Run** it
4. **Check section 9 (Overall Status)** - everything should show ✅

### Step 3: Test Signup

1. **Start your Next.js app**: `npm run dev`
2. **Go to**: `http://localhost:3000/login`
3. **Click "Sign Up"**
4. **Enter**:
   - Name: Test User
   - Email: test@example.com
   - Password: (at least 6 characters)
5. **Click "Sign Up"**

**Expected Result:**
- If email confirmation is disabled: You should be signed in and redirected
- If email confirmation is enabled: You'll see a message to check your email

### Step 4: Verify Profile Was Created

1. **Go to Supabase Dashboard** → **Table Editor**
2. **Select**: `user_profiles` table
3. **You should see** the new user with:
   - `id`: matching the user ID from auth.users
   - `role`: 'student'
   - `name`: the name you entered

## What the Migration Does

The `005_fix_signup_comprehensive.sql` migration:

1. **Creates/Updates the Function**:
   - `create_user_profile()` function with SECURITY DEFINER
   - This bypasses RLS to allow profile creation

2. **Grants Permissions**:
   - Allows `authenticated` users to execute
   - Allows `anon` users to execute (for signup)
   - Allows `service_role` to execute

3. **Creates Automatic Trigger**:
   - `on_auth_user_created` trigger
   - Automatically creates a profile when a user signs up
   - Uses the name from `raw_user_meta_data` or email prefix

4. **Fixes Existing Users**:
   - Finds all users in `auth.users` without profiles
   - Creates profiles for them automatically

## Troubleshooting

### Still Having Issues?

1. **Check Environment Variables**:
   ```bash
   # Make sure .env.local has:
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

2. **Restart Next.js Server**:
   ```bash
   # Stop server (Ctrl+C)
   npm run dev
   ```

3. **Check Supabase Logs**:
   - Go to **Supabase Dashboard** → **Logs** → **Postgres Logs**
   - Look for errors related to `create_user_profile` or `user_profiles`

4. **Verify Email Confirmation Settings**:
   - Go to **Authentication** → **Settings**
   - Check if "Confirm email" is enabled
   - For development, you can disable it

5. **Check Browser Console**:
   - Open browser DevTools (F12)
   - Check Console tab for errors
   - Check Network tab for failed API calls

### Common Error Messages

**"User profile already exists" (409)**
- This is OK - the profile was already created
- The user can proceed to sign in

**"Invalid user ID format" (400)**
- The userId passed to the API is not a valid UUID
- This shouldn't happen if using Supabase auth correctly

**"Failed to create profile. RPC function may not be available." (500)**
- The function doesn't exist or has permission issues
- Run migration `005_fix_signup_comprehensive.sql`

**"Invalid user ID. User does not exist in authentication system." (400)**
- The userId doesn't exist in `auth.users`
- This can happen if there's a timing issue
- The trigger should handle this automatically

## Manual Profile Creation (If Needed)

If you need to manually create a profile for an existing user:

```sql
-- Replace 'user-email@example.com' with the actual email
SELECT public.create_user_profile(
  (SELECT id FROM auth.users WHERE email = 'user-email@example.com'),
  'student',
  'User Name'
);
```

Or to make someone an admin:

```sql
-- First create the profile (if it doesn't exist)
SELECT public.create_user_profile(
  (SELECT id FROM auth.users WHERE email = 'admin@example.com'),
  'admin',
  'Admin Name'
);

-- Or update existing profile
UPDATE user_profiles
SET role = 'admin', name = 'Admin Name'
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@example.com');
```

## Next Steps

After fixing the signup issues:

1. ✅ Test signup with a new user
2. ✅ Test signin with existing users
3. ✅ Verify profiles are created automatically
4. ✅ Test admin functionality (if you have admin users)
5. ✅ Test student functionality

If you're still experiencing issues after following this guide, check:
- The diagnostic script output (section 9)
- Supabase Postgres logs
- Browser console errors
- Network tab in DevTools

