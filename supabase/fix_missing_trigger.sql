-- Quick fix: Add the missing trigger for automatic profile creation
-- Run this in Supabase SQL Editor

-- Step 1: Fix the create_user_profile function first (fix ambiguous column reference)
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

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO service_role;

-- Step 2: Create or replace the trigger function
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

-- Step 3: Drop existing trigger if it exists (to avoid conflicts)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Step 4: Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 5: Verify the trigger was created
SELECT 
  'Trigger Status' AS check_item,
  tgname AS trigger_name,
  tgrelid::regclass AS table_name,
  CASE 
    WHEN tgenabled = 'O' THEN '✅ ENABLED'
    WHEN tgenabled = 'D' THEN '❌ DISABLED'
    ELSE '⚠️ UNKNOWN'
  END AS status
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- Step 6: Fix any existing users without profiles
DO $$
DECLARE
  missing_user RECORD;
  fixed_count INTEGER := 0;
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
    fixed_count := fixed_count + 1;
  END LOOP;
  
  IF fixed_count > 0 THEN
    RAISE NOTICE 'Fixed % users without profiles', fixed_count;
  ELSE
    RAISE NOTICE 'All users already have profiles';
  END IF;
END $$;

-- Final verification
SELECT 
  'Final Status' AS summary,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgname = 'on_auth_user_created'
    ) THEN '✅ Trigger created successfully'
    ELSE '❌ Trigger creation failed'
  END AS trigger_status,
  (SELECT COUNT(*) 
   FROM auth.users au
   LEFT JOIN public.user_profiles up ON au.id = up.id
   WHERE up.id IS NULL AND au.deleted_at IS NULL) AS users_still_missing_profiles;

