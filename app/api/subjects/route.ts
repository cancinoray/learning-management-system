import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/subjects - Get all subjects
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user profile to check role
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // Get all subjects
    const { data: subjects, error } = await supabase
      .from('subjects')
      .select('*')
      .order('name', { ascending: true })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // If student, also get their access status for each subject
    if (profile.role === 'student') {
      const { data: requests } = await supabase
        .from('subject_access_requests')
        .select('subject_id, status')
        .eq('student_id', session.user.id)

      const subjectsWithAccess = subjects.map(subject => {
        const request = requests?.find(r => r.subject_id === subject.id)
        return {
          ...subject,
          accessStatus: request?.status || 'none', // 'none', 'pending', 'approved', 'rejected'
        }
      })

      return NextResponse.json(subjectsWithAccess)
    }

    return NextResponse.json(subjects)
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch subjects' },
      { status: 500 }
    )
  }
}

// POST /api/subjects - Create a new subject (admin/teacher only)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin or teacher
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile || (profile.role !== 'admin' && profile.role !== 'teacher')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { name, description } = body

    if (!name) {
      return NextResponse.json({ error: 'Subject name is required' }, { status: 400 })
    }

    // Create subject
    const { data: subject, error } = await supabase
      .from('subjects')
      .insert({
        name,
        description,
        teacher_id: profile.role === 'admin' ? session.user.id : session.user.id, // Admin can assign teacher
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(subject, { status: 201 })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create subject' },
      { status: 500 }
    )
  }
}

