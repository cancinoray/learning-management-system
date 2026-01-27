import Link from 'next/link'

export default function AdminDashboard() {
  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold mb-4">Admin Dashboard</h1>
      <p className="text-gray-600 mb-8">Welcome to the Learning Management System admin panel.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Materials</h2>
          <p className="text-gray-600 mb-4">Upload and manage learning materials</p>
          <Link href="/admin/materials" className="text-blue-600 hover:text-blue-800">
            Manage Materials →
          </Link>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Exercises</h2>
          <p className="text-gray-600 mb-4">Create and manage exercises for students</p>
          <Link href="/admin/exercises" className="text-blue-600 hover:text-blue-800">
            Manage Exercises →
          </Link>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Access Requests</h2>
          <p className="text-gray-600 mb-4">Review and approve student subject requests</p>
          <Link href="/admin/requests" className="text-blue-600 hover:text-blue-800">
            View Requests →
          </Link>
        </div>
      </div>
    </div>
  )
}

