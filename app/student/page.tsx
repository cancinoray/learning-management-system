'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface Subject {
  id: string
  name: string
  description: string | null
  accessStatus: 'none' | 'pending' | 'approved' | 'rejected'
}

export default function StudentDashboard() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const supabase = createClient()

  useEffect(() => {
    fetchSubjects()
  }, [])

  const fetchSubjects = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/subjects')
      if (!response.ok) {
        throw new Error('Failed to fetch subjects')
      }
      const data = await response.json()
      setSubjects(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load subjects')
    } finally {
      setLoading(false)
    }
  }

  const requestAccess = async (subjectId: string) => {
    try {
      setRequesting(subjectId)
      setError('')
      setSuccess('')

      const response = await fetch('/api/subjects/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subject_id: subjectId }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to request access')
      }

      setSuccess('Access request submitted successfully!')
      // Update the subject's access status
      setSubjects(prev =>
        prev.map(subj =>
          subj.id === subjectId ? { ...subj, accessStatus: 'pending' } : subj
        )
      )
    } catch (err: any) {
      setError(err.message || 'Failed to request access')
    } finally {
      setRequesting(null)
    }
  }

  const approvedSubjects = subjects.filter(s => s.accessStatus === 'approved')
  const pendingSubjects = subjects.filter(s => s.accessStatus === 'pending')
  const availableSubjects = subjects.filter(s => s.accessStatus === 'none' || s.accessStatus === 'rejected')

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="text-center">Loading subjects...</div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold mb-4">Student Dashboard</h1>
      <p className="text-gray-600 mb-8">Request access to subjects to view their content.</p>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded border border-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-100 text-green-700 rounded border border-green-300">
          {success}
        </div>
      )}

      {/* Approved Subjects */}
      {approvedSubjects.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">My Subjects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {approvedSubjects.map(subject => (
              <div key={subject.id} className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
                <h3 className="text-xl font-semibold mb-2">{subject.name}</h3>
                {subject.description && (
                  <p className="text-gray-600 mb-4">{subject.description}</p>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-green-600 font-medium">✓ Access Granted</span>
                  <Link
                    href={`/student/subjects/${subject.id}`}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    View Content →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Requests */}
      {pendingSubjects.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Pending Requests</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingSubjects.map(subject => (
              <div key={subject.id} className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
                <h3 className="text-xl font-semibold mb-2">{subject.name}</h3>
                {subject.description && (
                  <p className="text-gray-600 mb-4">{subject.description}</p>
                )}
                <span className="text-sm text-yellow-600 font-medium">⏳ Waiting for Approval</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Subjects */}
      {availableSubjects.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Available Subjects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableSubjects.map(subject => (
              <div key={subject.id} className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
                <h3 className="text-xl font-semibold mb-2">{subject.name}</h3>
                {subject.description && (
                  <p className="text-gray-600 mb-4">{subject.description}</p>
                )}
                <button
                  onClick={() => requestAccess(subject.id)}
                  disabled={requesting === subject.id}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {requesting === subject.id ? 'Requesting...' : 'Request Access'}
                </button>
                {subject.accessStatus === 'rejected' && (
                  <p className="text-sm text-red-600 mt-2">Previous request was rejected. You can request again.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subjects.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No subjects available at the moment.</p>
        </div>
      )}
    </div>
  )
}
