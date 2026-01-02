import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function StudentDashboard() {
  const supabase = await createClient()
  
  const [materialsRes, exercisesRes] = await Promise.all([
    supabase.from('learning_materials').select('id', { count: 'exact', head: true }),
    supabase.from('exercises').select('id', { count: 'exact', head: true }),
  ])

  const materialsCount = materialsRes.count || 0
  const exercisesCount = exercisesRes.count || 0

  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold mb-4">Student Dashboard</h1>
      <p className="text-gray-600 mb-8">Welcome to the Learning Management System.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Available Materials</h2>
          <p className="text-4xl font-bold text-blue-600 mb-2">{materialsCount}</p>
          <p className="text-gray-600 mb-4">materials available</p>
          <Link href="/student/materials" className="text-blue-600 hover:text-blue-800">
            View Materials →
          </Link>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Available Exercises</h2>
          <p className="text-4xl font-bold text-blue-600 mb-2">{exercisesCount}</p>
          <p className="text-gray-600 mb-4">exercises available</p>
          <Link href="/student/exercises" className="text-blue-600 hover:text-blue-800">
            View Exercises →
          </Link>
        </div>
      </div>
    </div>
  )
}

