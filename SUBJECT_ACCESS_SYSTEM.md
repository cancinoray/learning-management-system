# Subject Access Request System

This document describes the new subject access request system that allows students to request access to subjects and teachers to approve them.

## Overview

1. **Students** can browse available subjects and request access
2. **Teachers/Admins** can approve or reject access requests
3. Once approved, students can view the subject content

## Database Schema

### New Tables

1. **`subjects`** - Stores subject information
   - `id` (UUID, Primary Key)
   - `name` (TEXT, required)
   - `description` (TEXT, optional)
   - `teacher_id` (UUID, references auth.users)
   - `created_at` (Timestamp)

2. **`subject_access_requests`** - Stores student access requests
   - `id` (UUID, Primary Key)
   - `subject_id` (UUID, references subjects)
   - `student_id` (UUID, references auth.users)
   - `status` (TEXT: 'pending', 'approved', 'rejected')
   - `requested_at` (Timestamp)
   - `reviewed_at` (Timestamp, nullable)
   - `reviewed_by` (UUID, references auth.users, nullable)

### Updated Tables

- **`user_profiles`** - Added 'teacher' role support
- **`learning_materials`** - Added `subject_id` column
- **`exercises`** - Added `subject_id` column

## Setup Instructions

### 1. Run Database Migration

1. Go to **Supabase Dashboard** → **SQL Editor**
2. Open `supabase/migrations/006_add_subjects_and_access_requests.sql`
3. Copy and paste the entire contents
4. Click **Run**

This will:
- Create the `subjects` table
- Create the `subject_access_requests` table
- Add `subject_id` columns to existing tables
- Update `user_profiles` to support 'teacher' role
- Set up RLS policies

### 2. Disable Email Confirmation

See `DISABLE_EMAIL_CONFIRMATION.md` for instructions.

### 3. Create Subjects

Subjects can be created by:
- **Admins** - Can create subjects and assign teachers
- **Teachers** - Can create their own subjects

To create a subject via API:
```bash
POST /api/subjects
{
  "name": "Mathematics 101",
  "description": "Introduction to Mathematics"
}
```

## User Flows

### Student Flow

1. **Sign Up/Login**
   - Email confirmation is disabled
   - Email availability is checked during signup
   - User is signed in immediately

2. **Browse Subjects**
   - Student sees all available subjects
   - Subjects are categorized by access status:
     - **My Subjects** - Approved access
     - **Pending Requests** - Waiting for approval
     - **Available Subjects** - Can request access

3. **Request Access**
   - Click "Request Access" on any available subject
   - Request status changes to "pending"
   - Student waits for teacher approval

4. **View Content**
   - Once approved, subject appears in "My Subjects"
   - Student can click "View Content" to see materials and exercises

### Teacher/Admin Flow

1. **View Requests**
   - Go to Admin Dashboard → Access Requests
   - See all pending requests for subjects they teach

2. **Approve/Reject**
   - Click "Approve" to grant access
   - Click "Reject" to deny access
   - Student is notified of the decision

3. **Create Subjects**
   - Teachers can create new subjects
   - Admins can create subjects and assign teachers

## API Endpoints

### Subjects

- `GET /api/subjects` - Get all subjects (with access status for students)
- `POST /api/subjects` - Create a new subject (admin/teacher only)

### Access Requests

- `GET /api/subjects/requests` - Get access requests
  - Students see their own requests
  - Teachers see requests for their subjects
- `POST /api/subjects/requests` - Create access request (student only)
- `PATCH /api/subjects/requests` - Update request status (teacher/admin only)

## Pages

### Student Pages

- `/student` - Dashboard with subject selection
- `/student/subjects/[id]` - View subject content (to be implemented)

### Admin Pages

- `/admin` - Admin dashboard (updated with Access Requests link)
- `/admin/requests` - Review and approve access requests

## Features

### Email Check During Signup

- Supabase automatically checks if email is already registered
- If email exists, user sees: "This email is already registered. Please sign in instead."
- No separate API call needed - handled by Supabase auth

### Access Status

Each subject has an access status for students:
- **none** - No request made yet
- **pending** - Request submitted, waiting for approval
- **approved** - Access granted, can view content
- **rejected** - Request denied, can request again

### Row Level Security (RLS)

- Students can only see their own requests
- Teachers can see requests for their subjects
- Admins can see all requests
- All policies are enforced at the database level

## Next Steps

1. **Run the migration** (`006_add_subjects_and_access_requests.sql`)
2. **Disable email confirmation** (see `DISABLE_EMAIL_CONFIRMATION.md`)
3. **Create some subjects** (via API or directly in database)
4. **Test the flow**:
   - Sign up as a student
   - Request access to a subject
   - Sign in as teacher/admin
   - Approve the request
   - Sign back in as student
   - Verify subject appears in "My Subjects"

## Notes

- Email confirmation is disabled for simplicity
- Students must request access to each subject
- Teachers can approve/reject requests
- Once approved, students have permanent access (unless manually revoked)
- Subjects can be linked to materials and exercises via `subject_id`

