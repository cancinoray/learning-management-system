import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/subjects/requests - Get access requests
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    if (profile.role === 'student') {
      // Students see their own requests
      const { data: requests, error } = await supabase
        .from('subject_access_requests')
        .select(`
          *,
          subjects (
            id,
            name,
            description,
            teacher_id
          )
        `)
        .eq('student_id', session.user.id)
        .order('requested_at', { ascending: false })

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json(requests)
    } else {
      // Teachers/Admins see requests for their subjects
      const { data: requests, error } = await supabase
        .from('subject_access_requests')
        .select(`
          *,
          subjects!inner (
            id,
            name,
            description,
            teacher_id
          )
        `)
        .eq('subjects.teacher_id', session.user.id)
        .order('requested_at', { ascending: false })

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json(requests)
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch requests' },
      { status: 500 }
    )
  }
}

// POST /api/subjects/requests - Create access request (student only)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile || profile.role !== 'student') {
      return NextResponse.json({ error: 'Only students can request access' }, { status: 403 })
    }

    const body = await request.json()
    const { subject_id } = body

    if (!subject_id) {
      return NextResponse.json({ error: 'Subject ID is required' }, { status: 400 })
    }

    // Check if request already exists
    const { data: existing } = await supabase
      .from('subject_access_requests')
      .select('id, status')
      .eq('subject_id', subject_id)
      .eq('student_id', session.user.id)
      .single()

    if (existing) {
      if (existing.status === 'approved') {
        return NextResponse.json({ error: 'You already have access to this subject' }, { status: 400 })
      }
      if (existing.status === 'pending') {
        return NextResponse.json({ error: 'Request already pending' }, { status: 400 })
      }
      // If rejected, allow new request
    }

    // Create request
    const { data: request, error } = await supabase
      .from('subject_access_requests')
      .insert({
        subject_id,
        student_id: session.user.id,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(request, { status: 201 })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create request' },
      { status: 500 }
    )
  }
}

// PATCH /api/subjects/requests - Update request status (teacher/admin only)
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (!profile || (profile.role !== 'admin' && profile.role !== 'teacher')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { request_id, status } = body

    if (!request_id || !status) {
      return NextResponse.json({ error: 'Request ID and status are required' }, { status: 400 })
    }

    if (!['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    // Update request
    const { data: updatedRequest, error } = await supabase
      .from('subject_access_requests')
      .update({
        status,
        reviewed_at: new Date().toISOString(),
        reviewed_by: session.user.id,
      })
      .eq('id', request_id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(updatedRequest)
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update request' },
      { status: 500 }
    )
  }
}

