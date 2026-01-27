'use client'

import { useState, useEffect } from 'react'

interface AccessRequest {
  id: string
  subject_id: string
  student_id: string
  status: 'pending' | 'approved' | 'rejected'
  requested_at: string
  reviewed_at: string | null
  reviewed_by: string | null
  subjects: {
    id: string
    name: string
    description: string | null
    teacher_id: string
  }
}

export default function AccessRequestsPage() {
  const [requests, setRequests] = useState<AccessRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/subjects/requests')
      if (!response.ok) {
        throw new Error('Failed to fetch requests')
      }
      const data = await response.json()
      setRequests(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load requests')
    } finally {
      setLoading(false)
    }
  }

  const updateRequest = async (requestId: string, status: 'approved' | 'rejected') => {
    try {
      setProcessing(requestId)
      setError('')
      setSuccess('')

      const response = await fetch('/api/subjects/requests', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request_id: requestId,
          status,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update request')
      }

      setSuccess(`Request ${status} successfully!`)
      // Update the request in the list
      setRequests(prev =>
        prev.map(req =>
          req.id === requestId
            ? { ...req, status, reviewed_at: new Date().toISOString() }
            : req
        )
      )
    } catch (err: any) {
      setError(err.message || 'Failed to update request')
    } finally {
      setProcessing(null)
    }
  }

  const pendingRequests = requests.filter(r => r.status === 'pending')
  const processedRequests = requests.filter(r => r.status !== 'pending')

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="text-center">Loading requests...</div>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold mb-4">Subject Access Requests</h1>
      <p className="text-gray-600 mb-8">Review and approve student requests for subject access.</p>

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

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Pending Requests ({pendingRequests.length})</h2>
          <div className="space-y-4">
            {pendingRequests.map(request => (
              <div
                key={request.id}
                className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">{request.subjects.name}</h3>
                    {request.subjects.description && (
                      <p className="text-gray-600 mb-2">{request.subjects.description}</p>
                    )}
                    <p className="text-sm text-gray-500">
                      Requested: {new Date(request.requested_at).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-500">
                      Student ID: {request.student_id.substring(0, 8)}...
                    </p>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => updateRequest(request.id, 'approved')}
                      disabled={processing === request.id}
                      className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processing === request.id ? 'Processing...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => updateRequest(request.id, 'rejected')}
                      disabled={processing === request.id}
                      className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processing === request.id ? 'Processing...' : 'Reject'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Processed Requests */}
      {processedRequests.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Processed Requests</h2>
          <div className="space-y-4">
            {processedRequests.map(request => (
              <div
                key={request.id}
                className={`bg-white p-6 rounded-lg shadow border-l-4 ${
                  request.status === 'approved' ? 'border-green-500' : 'border-red-500'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">{request.subjects.name}</h3>
                    <p className="text-sm text-gray-500 mb-2">
                      Requested: {new Date(request.requested_at).toLocaleDateString()}
                    </p>
                    {request.reviewed_at && (
                      <p className="text-sm text-gray-500">
                        {request.status === 'approved' ? 'Approved' : 'Rejected'}:{' '}
                        {new Date(request.reviewed_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="ml-4">
                    <span
                      className={`px-3 py-1 rounded text-sm font-medium ${
                        request.status === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {request.status === 'approved' ? '✓ Approved' : '✗ Rejected'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {requests.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No access requests at the moment.</p>
        </div>
      )}
    </div>
  )
}

