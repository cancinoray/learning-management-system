-- Create a SECURITY DEFINER function to insert user profiles
-- This bypasses RLS and allows profile creation during signup
-- Drop the function first if it exists (needed when changing parameter names)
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
  INSERT INTO public.user_profiles (id, role, name)
  VALUES (p_user_id, p_user_role, p_user_name)
  ON CONFLICT (id) DO UPDATE
  SET name = COALESCE(EXCLUDED.name, public.user_profiles.name);
  
  -- Fetch the inserted/updated row into variables to avoid ambiguity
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

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text) TO anon;
