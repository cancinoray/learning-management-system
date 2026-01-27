-- Verification queries for create_user_profile function
-- Run these in Supabase SQL Editor to verify the function exists and works

-- 1. Check if the function exists
SELECT 
  p.proname AS function_name,
  pg_get_function_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

-- 2. Check the function definition
SELECT pg_get_functiondef('public.create_user_profile'::regproc);

-- 3. Test the function (replace with a test UUID - this will fail if user doesn't exist, but shows if function works)
-- DO NOT run this with a real user_id unless you want to test
-- SELECT * FROM public.create_user_profile('00000000-0000-0000-0000-000000000000'::uuid, 'student', 'Test User');

-- 4. Check if user_profiles table exists and has correct structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'user_profiles'
ORDER BY ordinal_position;

-- 5. Check RLS policies on user_profiles
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'user_profiles';

