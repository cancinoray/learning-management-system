# Database Migrations

These SQL files contain the database schema for the Learning Management System.

## Setup Instructions

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Run the migration files in order:
   - `001_initial_schema.sql` - Creates all tables and RLS policies
   - `002_fix_user_profiles_insert.sql` - Fixes infinite recursion issue for user signup (run this if you're getting recursion errors)

## Tables Created

- `user_profiles` - Extends Supabase auth.users with role information
- `learning_materials` - Stores uploaded learning materials
- `exercises` - Stores exercise definitions
- `exercise_questions` - Stores questions for each exercise
- `student_submissions` - Stores student answers and scores

## Row Level Security (RLS)

All tables have RLS enabled with policies that:
- Allow students to view materials and exercises
- Allow students to create their own submissions
- Allow admins to manage all resources
- Restrict updates/deletes to admins only
