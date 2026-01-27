-- Diagnostic queries to identify signin issues
-- Run these in Supabase SQL Editor

-- 1. Check if create_user_profile function exists and its signature
SELECT 
  p.proname AS function_name,
  pg_get_function_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

-- 2. Check users without profiles (this is likely the issue!)
SELECT 
  au.id,
  au.email,
  au.created_at,
  au.email_confirmed_at,
  CASE WHEN up.id IS NULL THEN 'MISSING PROFILE' ELSE 'HAS PROFILE' END AS profile_status
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
ORDER BY au.created_at DESC
LIMIT 20;

-- 3. Count users without profiles
SELECT 
  COUNT(*) AS users_without_profiles
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL;

-- 4. Check if user_profiles table exists and structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'user_profiles'
ORDER BY ordinal_position;

-- 5. Check RLS policies (should allow authenticated users to read their own profile)
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'user_profiles';

-- 6. Test: Try to create a profile for a user that doesn't have one
-- Replace 'USER_EMAIL_HERE' with the email of a user having signin issues
-- This will show if the function works
/*
DO $$
DECLARE
  test_user_id UUID;
BEGIN
  SELECT id INTO test_user_id 
  FROM auth.users 
  WHERE email = 'USER_EMAIL_HERE' 
  LIMIT 1;
  
  IF test_user_id IS NOT NULL THEN
    PERFORM public.create_user_profile(test_user_id, 'student', 'Test User');
    RAISE NOTICE 'Profile created for user: %', test_user_id;
  ELSE
    RAISE NOTICE 'User not found';
  END IF;
END $$;
*/

