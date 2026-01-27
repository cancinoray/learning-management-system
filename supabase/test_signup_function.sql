-- Test the create_user_profile function
-- This will help identify if the function works correctly

-- First, check if function exists
SELECT 
  p.proname AS function_name,
  p.prosecdef AS is_security_definer,
  pg_get_function_arguments(p.oid) AS arguments
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

-- Test 1: Try to call the function with a test user ID
-- Replace 'YOUR_TEST_USER_ID' with an actual user ID from auth.users
-- This will show if the function syntax is correct
/*
DO $$
DECLARE
  test_user_id UUID;
  test_result RECORD;
BEGIN
  -- Get a real user ID from auth.users (or use a known one)
  SELECT id INTO test_user_id 
  FROM auth.users 
  LIMIT 1;
  
  IF test_user_id IS NOT NULL THEN
    -- Try to call the function
    SELECT * INTO test_result
    FROM public.create_user_profile(test_user_id, 'student', 'Test User');
    
    RAISE NOTICE 'Function call successful! User ID: %, Result: %', test_user_id, test_result;
  ELSE
    RAISE NOTICE 'No users found in auth.users';
  END IF;
END $$;
*/

-- Test 2: Check if function can be called via RPC (simulating what the API does)
-- This requires a real user ID
-- SELECT * FROM public.create_user_profile(
--   'REPLACE_WITH_REAL_USER_ID'::uuid,
--   'student'::text,
--   'Test User'::text
-- );

-- Test 3: Check the function definition to see if there are any syntax issues
SELECT pg_get_functiondef('public.create_user_profile'::regproc);

-- Test 4: Verify the function parameters match what the API is calling
-- The API calls: create_user_profile(p_user_id, p_user_role, p_user_name)
-- Check if these parameter names exist
SELECT 
  p.proname,
  unnest(p.proargnames) AS parameter_name,
  format_type(unnest(p.proargtypes), NULL) AS parameter_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'create_user_profile';

