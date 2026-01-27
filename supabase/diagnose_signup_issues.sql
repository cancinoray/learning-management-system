-- Comprehensive diagnostic script for signup issues
-- Run this in Supabase SQL Editor to identify problems

-- ============================================
-- 1. CHECK FUNCTION EXISTS AND PERMISSIONS
-- ============================================
SELECT 
  '1. Function Check' AS section,
  p.proname AS function_name,
  CASE 
    WHEN p.prosecdef THEN '✅ SECURITY DEFINER' 
    ELSE '❌ NOT SECURITY DEFINER' 
  END AS security_status,
  pg_get_function_arguments(p.oid) AS arguments
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

-- Check function permissions
SELECT 
  '2. Function Permissions' AS section,
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND routine_name = 'create_user_profile'
ORDER BY grantee, privilege_type;

-- ============================================
-- 3. CHECK TRIGGER EXISTS
-- ============================================
SELECT 
  '3. Trigger Check' AS section,
  tgname AS trigger_name,
  tgrelid::regclass AS table_name,
  CASE 
    WHEN tgenabled = 'O' THEN '✅ ENABLED'
    WHEN tgenabled = 'D' THEN '❌ DISABLED'
    ELSE '⚠️ UNKNOWN'
  END AS status
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- ============================================
-- 4. CHECK USERS WITHOUT PROFILES
-- ============================================
SELECT 
  '4. Users Without Profiles' AS section,
  au.id,
  au.email,
  au.created_at,
  au.email_confirmed_at,
  '❌ MISSING PROFILE' AS status
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL
  AND au.deleted_at IS NULL
ORDER BY au.created_at DESC;

-- Count summary
SELECT 
  '5. Summary Count' AS section,
  COUNT(*) AS users_without_profiles,
  'Users in auth.users without corresponding user_profiles' AS description
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL
  AND au.deleted_at IS NULL;

-- ============================================
-- 6. CHECK TABLE STRUCTURE
-- ============================================
SELECT 
  '6. Table Structure' AS section,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'user_profiles'
ORDER BY ordinal_position;

-- ============================================
-- 7. CHECK RLS POLICIES
-- ============================================
SELECT 
  '7. RLS Policies' AS section,
  policyname,
  cmd AS command,
  qual AS using_clause,
  with_check AS with_check_clause
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY cmd, policyname;

-- ============================================
-- 8. CHECK RLS STATUS
-- ============================================
SELECT 
  '8. RLS Status' AS section,
  tablename,
  rowsecurity AS rls_enabled,
  (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'user_profiles') AS policy_count
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'user_profiles';

-- ============================================
-- 9. OVERALL STATUS SUMMARY
-- ============================================
SELECT 
  '9. Overall Status' AS section,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON p.pronamespace = n.oid
      WHERE n.nspname = 'public' AND p.proname = 'create_user_profile'
    ) THEN '✅ Function exists'
    ELSE '❌ Function MISSING'
  END AS function_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgname = 'on_auth_user_created'
    ) THEN '✅ Trigger exists'
    ELSE '❌ Trigger MISSING'
  END AS trigger_status,
  CASE 
    WHEN has_function_privilege('authenticated', 'public.create_user_profile(uuid, text, text)', 'EXECUTE')
    THEN '✅ Authenticated can execute'
    ELSE '❌ Authenticated CANNOT execute'
  END AS authenticated_permission,
  CASE 
    WHEN has_function_privilege('anon', 'public.create_user_profile(uuid, text, text)', 'EXECUTE')
    THEN '✅ Anon can execute'
    ELSE '❌ Anon CANNOT execute'
  END AS anon_permission;

-- ============================================
-- 10. TEST FUNCTION CALL (if you have a test user)
-- ============================================
-- Uncomment and replace USER_ID with an actual user ID to test
/*
SELECT 
  '10. Function Test' AS section,
  * 
FROM public.create_user_profile(
  'USER_ID_HERE'::uuid,
  'student'::text,
  'Test User'::text
);
*/

