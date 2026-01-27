-- Complete verification of signup setup
-- Run this to verify everything is configured correctly

-- 1. Verify function exists with correct signature
SELECT 
  p.proname AS function_name,
  p.prosecdef AS is_security_definer,
  pg_get_function_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type,
  CASE 
    WHEN p.prosecdef THEN '✅ SECURITY DEFINER (bypasses RLS)' 
    ELSE '❌ NOT SECURITY DEFINER (subject to RLS)' 
  END AS security_status
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

-- 2. Verify function permissions
SELECT 
  p.proname AS function_name,
  r.rolname AS role_name,
  has_function_privilege(r.rolname, 'public.create_user_profile(uuid, text, text)', 'EXECUTE') AS can_execute
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
CROSS JOIN pg_roles r
WHERE p.proname = 'create_user_profile'
  AND n.nspname = 'public'
  AND r.rolname IN ('authenticated', 'anon', 'service_role')
ORDER BY r.rolname;

-- Better way to check permissions:
SELECT 
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND routine_name = 'create_user_profile'
ORDER BY grantee, privilege_type;

-- 3. Verify user_profiles table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'user_profiles'
ORDER BY ordinal_position;

-- 4. Verify RLS is enabled and policies exist
SELECT 
  tablename,
  rowsecurity AS rls_enabled,
  (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'user_profiles') AS policy_count
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'user_profiles';

-- 5. List all policies on user_profiles
SELECT 
  policyname,
  cmd AS command,
  qual AS using_clause,
  with_check AS with_check_clause
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY cmd, policyname;

-- 6. Test: Check if we can see the function definition
SELECT pg_get_functiondef('public.create_user_profile'::regproc);

-- 7. Summary check
SELECT 
  'Function exists' AS check_item,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON p.pronamespace = n.oid
      WHERE n.nspname = 'public' AND p.proname = 'create_user_profile'
    ) THEN '✅ YES'
    ELSE '❌ NO'
  END AS status
UNION ALL
SELECT 
  'Function is SECURITY DEFINER',
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON p.pronamespace = n.oid
      WHERE n.nspname = 'public' 
        AND p.proname = 'create_user_profile'
        AND p.prosecdef = true
    ) THEN '✅ YES'
    ELSE '❌ NO'
  END
UNION ALL
SELECT 
  'Function has execute permission for authenticated',
  CASE 
    WHEN has_function_privilege('authenticated', 'public.create_user_profile(uuid, text, text)', 'EXECUTE')
    THEN '✅ YES'
    ELSE '❌ NO'
  END
UNION ALL
SELECT 
  'Function has execute permission for anon',
  CASE 
    WHEN has_function_privilege('anon', 'public.create_user_profile(uuid, text, text)', 'EXECUTE')
    THEN '✅ YES'
    ELSE '❌ NO'
  END
UNION ALL
SELECT 
  'user_profiles table exists',
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'user_profiles'
    ) THEN '✅ YES'
    ELSE '❌ NO'
  END
UNION ALL
SELECT 
  'RLS is enabled on user_profiles',
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_tables
      WHERE schemaname = 'public' 
        AND tablename = 'user_profiles'
        AND rowsecurity = true
    ) THEN '✅ YES'
    ELSE '❌ NO'
  END;

