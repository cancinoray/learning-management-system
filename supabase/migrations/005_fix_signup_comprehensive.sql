-- Comprehensive fix for signup and user profile creation
-- This migration ensures:
-- 1. The create_user_profile function exists and has proper permissions
-- 2. A trigger automatically creates profiles when users sign up
-- 3. All necessary permissions are granted

-- Step 1: Ensure create_user_profile function exists and is correct
DROP FUNCTION IF EXISTS public.create_user_profile(uuid, text, text);

CREATE OR REPLACE FUNCTION public.create_user_profile(
  p_user_id UUID,
  p_user_role TEXT DEFAULT 'student',
  p_user_name TEXT DEFAULT NULL
)
RETURNS TABLE(id UUID, role TEXT, name TEXT, created_at TIMESTAMP WITH TIME ZONE)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_role TEXT;
  v_name TEXT;
  v_created_at TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Insert the profile (bypasses RLS due to SECURITY DEFINER)
  -- Use constraint name to avoid ambiguity with RETURN TABLE column names
  INSERT INTO public.user_profiles (id, role, name)
  VALUES (p_user_id, p_user_role, p_user_name)
  ON CONFLICT ON CONSTRAINT user_profiles_pkey DO UPDATE
  SET 
    name = COALESCE(EXCLUDED.name, public.user_profiles.name),
    role = COALESCE(EXCLUDED.role, public.user_profiles.role);
  
  -- Fetch the inserted/updated row
  SELECT 
    up.id,
    up.role,
    up.name,
    up.created_at
  INTO 
    v_id,
    v_role,
    v_name,
    v_created_at
  FROM public.user_profiles up
  WHERE up.id = p_user_id;
  
  -- Return the values
  RETURN QUERY SELECT v_id, v_role, v_name, v_created_at;
END;
$$;

-- Step 2: Grant execute permissions to authenticated and anon users
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO service_role;

-- Step 3: Create or replace the trigger function for automatic profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Use the create_user_profile function to ensure consistency
  PERFORM public.create_user_profile(
    new.id,
    'student',
    COALESCE(new.raw_user_meta_data->>'name', SPLIT_PART(new.email, '@', 1))
  );
  RETURN new;
END;
$$;

-- Step 4: Drop existing trigger if it exists and create a new one
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 5: Fix any existing users without profiles
-- This uses the function to ensure consistency
DO $$
DECLARE
  missing_user RECORD;
BEGIN
  FOR missing_user IN
    SELECT 
      au.id,
      COALESCE(
        au.raw_user_meta_data->>'name',
        SPLIT_PART(au.email, '@', 1)
      ) AS name
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    WHERE up.id IS NULL
      AND au.deleted_at IS NULL
  LOOP
    PERFORM public.create_user_profile(
      missing_user.id,
      'student',
      missing_user.name
    );
  END LOOP;
END $$;

-- Step 6: Verify the setup
DO $$
DECLARE
  function_exists BOOLEAN;
  trigger_exists BOOLEAN;
  users_without_profiles INTEGER;
BEGIN
  -- Check if function exists
  SELECT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public' AND p.proname = 'create_user_profile'
  ) INTO function_exists;
  
  -- Check if trigger exists
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  -- Count users without profiles
  SELECT COUNT(*) INTO users_without_profiles
  FROM auth.users au
  LEFT JOIN public.user_profiles up ON au.id = up.id
  WHERE up.id IS NULL AND au.deleted_at IS NULL;
  
  -- Report status
  RAISE NOTICE 'Setup Status:';
  RAISE NOTICE '  Function exists: %', function_exists;
  RAISE NOTICE '  Trigger exists: %', trigger_exists;
  RAISE NOTICE '  Users without profiles: %', users_without_profiles;
  
  IF NOT function_exists THEN
    RAISE WARNING 'create_user_profile function was not created!';
  END IF;
  
  IF NOT trigger_exists THEN
    RAISE WARNING 'on_auth_user_created trigger was not created!';
  END IF;
  
  IF users_without_profiles > 0 THEN
    RAISE WARNING 'There are still % users without profiles', users_without_profiles;
  END IF;
END $$;

