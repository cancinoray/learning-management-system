-- Fix users who don't have profiles (likely from before the function was working)
-- This creates profiles for any auth.users that don't have a corresponding user_profiles entry

-- Create profiles for users missing them
-- Uses the SECURITY DEFINER function to bypass RLS
INSERT INTO public.user_profiles (id, role, name)
SELECT 
  au.id,
  'student'::TEXT AS role,
  COALESCE(
    au.raw_user_meta_data->>'name',
    SPLIT_PART(au.email, '@', 1)
  ) AS name
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL
  AND au.deleted_at IS NULL;

-- Verify the fix
SELECT 
  COUNT(*) AS users_fixed,
  'Profiles created for users without profiles' AS message
FROM auth.users au
INNER JOIN public.user_profiles up ON au.id = up.id
WHERE au.deleted_at IS NULL;

