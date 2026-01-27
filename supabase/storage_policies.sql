-- Storage Bucket Policies for 'materials' bucket
-- Run this in Supabase SQL Editor if you're having issues creating policies through the UI

-- First, make sure RLS is enabled on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow authenticated users to read files
CREATE POLICY "Allow authenticated read"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'materials');

-- Policy 2: Allow admins to upload files
CREATE POLICY "Allow admin upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'materials' AND
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Policy 3: Allow admins to delete files
CREATE POLICY "Allow admin delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'materials' AND
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- If you get "policy already exists" errors, drop them first:
-- DROP POLICY IF EXISTS "Allow authenticated read" ON storage.objects;
-- DROP POLICY IF EXISTS "Allow admin upload" ON storage.objects;
-- DROP POLICY IF EXISTS "Allow admin delete" ON storage.objects;

