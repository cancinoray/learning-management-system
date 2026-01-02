import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('exercises')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', session.user.id)
    .single()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { title, type, material_id, questions } = body

  // Create exercise
  const { data: exercise, error: exerciseError } = await supabase
    .from('exercises')
    .insert({
      title,
      type,
      material_id,
      created_by: session.user.id,
    })
    .select()
    .single()

  if (exerciseError) {
    return NextResponse.json({ error: exerciseError.message }, { status: 500 })
  }

  // Create questions
  const questionsData = questions.map((q: any) => ({
    exercise_id: exercise.id,
    question_text: q.question_text,
    question_type: q.question_type,
    correct_answer: q.correct_answer,
    options: q.options,
  }))

  const { data: createdQuestions, error: questionsError } = await supabase
    .from('exercise_questions')
    .insert(questionsData)
    .select()

  if (questionsError) {
    // Rollback exercise creation
    await supabase.from('exercises').delete().eq('id', exercise.id)
    return NextResponse.json({ error: questionsError.message }, { status: 500 })
  }

  return NextResponse.json({ ...exercise, questions: createdQuestions }, { status: 201 })
}

