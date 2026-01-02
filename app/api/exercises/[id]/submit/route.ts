import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { answers } = body

  // Get exercise with questions
  const { data: exercise, error: exerciseError } = await supabase
    .from('exercises')
    .select('*, exercise_questions(*)')
    .eq('id', params.id)
    .single()

  if (exerciseError || !exercise) {
    return NextResponse.json({ error: 'Exercise not found' }, { status: 404 })
  }

  // Calculate score
  const questions = exercise.exercise_questions || []
  const totalQuestions = questions.length
  let correctAnswers = 0

  questions.forEach((question: any) => {
    const studentAnswer = (answers[question.id] || '').trim().toLowerCase()
    const correctAnswer = question.correct_answer.trim().toLowerCase()
    if (studentAnswer === correctAnswer) {
      correctAnswers++
    }
  })

  const score = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0

  // Check if submission exists
  const { data: existing } = await supabase
    .from('student_submissions')
    .select('id')
    .eq('exercise_id', params.id)
    .eq('student_id', session.user.id)
    .single()

  let submission
  if (existing) {
    // Update existing submission
    const { data, error } = await supabase
      .from('student_submissions')
      .update({ answers, score })
      .eq('id', existing.id)
      .select()
      .single()
    submission = data
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
  } else {
    // Create new submission
    const { data, error } = await supabase
      .from('student_submissions')
      .insert({
        exercise_id: params.id,
        student_id: session.user.id,
        answers,
        score,
      })
      .select()
      .single()
    submission = data
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
  }

  return NextResponse.json(submission)
}

