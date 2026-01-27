-- Create subjects table
CREATE TABLE IF NOT EXISTS subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  teacher_id UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(name, teacher_id) -- Each teacher can have unique subject names
);

-- Create subject_access_requests table
CREATE TABLE IF NOT EXISTS subject_access_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES auth.users(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID REFERENCES auth.users(id),
  UNIQUE(subject_id, student_id) -- One request per student per subject
);

-- Add subject_id to learning_materials and exercises
ALTER TABLE learning_materials 
ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE;

ALTER TABLE exercises 
ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE subject_access_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for subjects
-- Anyone authenticated can view subjects
CREATE POLICY "Anyone authenticated can view subjects"
  ON subjects FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only admins/teachers can create subjects
CREATE POLICY "Admins and teachers can create subjects"
  ON subjects FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role IN ('admin', 'teacher')
    )
  );

-- Teachers can update their own subjects, admins can update any
CREATE POLICY "Teachers can update their own subjects"
  ON subjects FOR UPDATE
  USING (
    teacher_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Teachers can delete their own subjects, admins can delete any
CREATE POLICY "Teachers can delete their own subjects"
  ON subjects FOR DELETE
  USING (
    teacher_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for subject_access_requests
-- Students can view their own requests
CREATE POLICY "Students can view their own requests"
  ON subject_access_requests FOR SELECT
  USING (student_id = auth.uid());

-- Teachers can view requests for their subjects
CREATE POLICY "Teachers can view requests for their subjects"
  ON subject_access_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM subjects
      WHERE subjects.id = subject_access_requests.subject_id
        AND subjects.teacher_id = auth.uid()
    )
  );

-- Admins can view all requests
CREATE POLICY "Admins can view all requests"
  ON subject_access_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Students can create requests
CREATE POLICY "Students can create requests"
  ON subject_access_requests FOR INSERT
  WITH CHECK (
    student_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'student'
    )
  );

-- Teachers can update requests for their subjects
CREATE POLICY "Teachers can update requests for their subjects"
  ON subject_access_requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM subjects
      WHERE subjects.id = subject_access_requests.subject_id
        AND subjects.teacher_id = auth.uid()
    )
  );

-- Admins can update any request
CREATE POLICY "Admins can update any request"
  ON subject_access_requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_subjects_teacher_id ON subjects(teacher_id);
CREATE INDEX IF NOT EXISTS idx_subject_access_requests_subject_id ON subject_access_requests(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_access_requests_student_id ON subject_access_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_subject_access_requests_status ON subject_access_requests(status);
CREATE INDEX IF NOT EXISTS idx_learning_materials_subject_id ON learning_materials(subject_id);
CREATE INDEX IF NOT EXISTS idx_exercises_subject_id ON exercises(subject_id);

-- Update user_profiles to support teacher role
-- First, drop all policies that reference the role column
DROP POLICY IF EXISTS "Only admins can insert materials" ON learning_materials;
DROP POLICY IF EXISTS "Only admins can update materials" ON learning_materials;
DROP POLICY IF EXISTS "Only admins can delete materials" ON learning_materials;
DROP POLICY IF EXISTS "Only admins can insert exercises" ON exercises;
DROP POLICY IF EXISTS "Only admins can update exercises" ON exercises;
DROP POLICY IF EXISTS "Only admins can delete exercises" ON exercises;
DROP POLICY IF EXISTS "Only admins can insert questions" ON exercise_questions;
DROP POLICY IF EXISTS "Only admins can update questions" ON exercise_questions;
DROP POLICY IF EXISTS "Only admins can delete questions" ON exercise_questions;
DROP POLICY IF EXISTS "Admins can view all submissions" ON student_submissions;
DROP POLICY IF EXISTS "Students can insert their own submissions" ON student_submissions;
DROP POLICY IF EXISTS "Only admins can update submissions" ON student_submissions;

-- Drop the constraint
ALTER TABLE user_profiles 
DROP CONSTRAINT IF EXISTS user_profiles_role_check;

-- Add the new constraint with teacher role
ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check 
CHECK (role IN ('student', 'admin', 'teacher'));

-- Recreate the policies (now they can reference the updated constraint)
CREATE POLICY "Only admins can insert materials"
  ON learning_materials FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can update materials"
  ON learning_materials FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete materials"
  ON learning_materials FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can insert exercises"
  ON exercises FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can update exercises"
  ON exercises FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete exercises"
  ON exercises FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can insert questions"
  ON exercise_questions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can update questions"
  ON exercise_questions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete questions"
  ON exercise_questions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can view all submissions"
  ON student_submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Students can insert their own submissions"
  ON student_submissions FOR INSERT
  WITH CHECK (
    auth.uid() = student_id AND
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'student'
    )
  );

CREATE POLICY "Only admins can update submissions"
  ON student_submissions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

