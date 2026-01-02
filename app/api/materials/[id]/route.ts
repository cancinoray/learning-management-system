import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

  // Get material to delete file
  const { data: material } = await supabase
    .from('learning_materials')
    .select('file_url')
    .eq('id', params.id)
    .single()

  if (material?.file_url) {
    // Extract file path from URL
    const urlParts = material.file_url.split('/materials/')
    if (urlParts[1]) {
      await supabase.storage.from('materials').remove([urlParts[1]])
    }
  }

  const { error } = await supabase
    .from('learning_materials')
    .delete()
    .eq('id', params.id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({}, { status: 204 })
}

