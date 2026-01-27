-- Verify RLS policies and function are set up correctly for signin
-- Run this in Supabase SQL Editor

-- 1. Verify create_user_profile function exists and is SECURITY DEFINER
SELECT 
  p.proname AS function_name,
  p.prosecdef AS is_security_definer,
  pg_get_function_arguments(p.oid) AS arguments,
  CASE 
    WHEN p.prosecdef THEN 'YES - Bypasses RLS' 
    ELSE 'NO - Subject to RLS' 
  END AS rls_bypass
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

-- 2. Verify RLS is enabled on user_profiles
SELECT 
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'user_profiles';

-- 3. List all policies on user_profiles (should match what you showed)
SELECT 
  policyname,
  cmd AS command,
  CASE 
    WHEN qual IS NULL THEN 'No USING clause'
    ELSE qual::text
  END AS using_clause,
  CASE 
    WHEN with_check IS NULL THEN 'No WITH CHECK clause'
    ELSE with_check::text
  END AS with_check_clause
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY cmd, policyname;

-- 4. Test: Check if a user can read their own profile (when authenticated)
-- This simulates what happens during signin
-- Replace 'USER_ID_HERE' with an actual user ID from auth.users
/*
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'USER_ID_HERE';
SELECT * FROM user_profiles WHERE id = 'USER_ID_HERE';
*/

-- 5. Verify the function can be called (test with a dummy UUID - will fail but shows if function exists)
-- DO NOT run this with a real user_id unless you want to test
-- SELECT * FROM public.create_user_profile('00000000-0000-0000-0000-000000000000'::uuid, 'student', 'Test');

-- 6. Check for users without profiles (these will cause signin issues)
SELECT 
  COUNT(*) AS users_without_profiles,
  'Run migration 004_fix_missing_profiles.sql to fix' AS action
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL
  AND au.deleted_at IS NULL;

