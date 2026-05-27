import { useState, useEffect } from 'react'
import { Calendar, Clock, User, Mail, Phone, MessageSquare, Check, X, Bell, Filter, Search, Eye, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Link } from 'react-router-dom'
import { ctaDemoRequestAPI, statsAPI } from '@/lib/api'

const notifications = [
  { id: 1, type: 'new_request', message: 'New demo request from John Smith', time: '5 minutes ago', read: false },
  { id: 2, type: 'scheduled', message: 'Demo scheduled with Sarah Johnson for March 18', time: '1 hour ago', read: false },
  { id: 3, type: 'completed', message: 'Demo completed with David Wilson', time: '2 hours ago', read: true },
  { id: 4, type: 'reminder', message: 'Reminder: Demo with Emily Brown tomorrow at 3:00 PM', time: '3 hours ago', read: true }
]

export default function ScheduleDemo() {
  const [demoRequests, setDemoRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [showNotifications, setShowNotifications] = useState(false)
  const [unreadCount, setUnreadCount] = useState(2)
  const [stats, setStats] = useState({
    eventsManaged: 12000,
    activeCompanies: 700,
    happyCustomers: 53000,
    uptime: "99.9%"
  })
  const [showStatsEditor, setShowStatsEditor] = useState(false)

  // Fetch current stats from backend
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/stats')
        if (response.ok) {
          const data = await response.json()
          setStats({
            eventsManaged: data.eventsManaged || 12000,
            activeCompanies: data.activeCompanies || 700,
            happyCustomers: data.happyCustomers || 53000,
            uptime: data.uptime || "99.9%"
          })
        }
      } catch (error) {
        console.error('Failed to fetch stats:', error)
      }
    }
    fetchStats()
  }, [])

  // Fetch demo requests from database
  useEffect(() => {
    const fetchDemoRequests = async () => {
      try {
        const data = await ctaDemoRequestAPI.getAll()
        setDemoRequests(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error('Error fetching demo requests:', error)
        setDemoRequests([])
      } finally {
        setLoading(false)
      }
    }

    fetchDemoRequests()
  }, [])

  // Show loading state
  if (loading) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-600">Loading demo requests...</p>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">{error}</p>
        <p className="text-sm text-gray-500">Please try refreshing the page</p>
      </div>
    )
  }

  // Show empty state
  if (!demoRequests || demoRequests.length === 0) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-600">No demo requests found</p>
        <p className="text-sm text-gray-500">New demo requests will appear here</p>
      </div>
    )
  }

  const filteredRequests = demoRequests.filter(request => {
    const matchesSearch = searchTerm === '' ||
      request.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || request.status === statusFilter
    const matchesPriority = priorityFilter === 'all' || (request.priority && request.priority === priorityFilter)

    if (process.env.NODE_ENV === 'development') {
      console.log('Filtering request:', request.userName, {
        matchesSearch,
        matchesStatus,
        matchesPriority,
        searchTerm,
        statusFilter,
        priorityFilter
      })
    }

    return matchesSearch && matchesStatus && matchesPriority
  })

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800'
      case 'scheduled': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'
      case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
      case 'medium': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800'
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  const updateRequestStatus = async (id, newStatus) => {
    try {
      await ctaDemoRequestAPI.update(id, { status: newStatus })
      setDemoRequests(prev => prev.map(request =>
        request._id === id ? { ...request, status: newStatus } : request
      ))
      setSelectedRequest(prev => prev && prev._id === id ? { ...prev, status: newStatus } : prev)
    } catch (error) {
      console.error('Error updating request status:', error)
    }
  }

  const deleteRequest = async (id) => {
    try {
      await ctaDemoRequestAPI.delete(id)
      setDemoRequests(prev => prev.filter(request => request._id !== id))
      setSelectedRequest(null)
    } catch (error) {
      console.error('Error deleting request:', error)
    }
  }

  const markNotificationAsRead = (id) => {
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleStatsUpdate = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/stats', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(stats)
      })
      
      if (response.ok) {
        alert('Stats updated successfully!')
        setShowStatsEditor(false)
      } else {
        alert('Failed to update stats')
      }
    } catch (error) {
      console.error('Error updating stats:', error)
      alert('Failed to update stats')
    }
  }

  const pendingCount = demoRequests.filter(r => r.status === 'pending').length
  const scheduledCount = demoRequests.filter(r => r.status === 'scheduled').length
  const completedCount = demoRequests.filter(r => r.status === 'completed').length

  // Debug log for filtered results
  console.log('Filtered results:', {
    total: demoRequests.length,
    filtered: filteredRequests.length,
    searchTerm,
    statusFilter,
    priorityFilter,
    firstItem: filteredRequests[0]
  })

  // Test render - show first item data
  console.log('First request data:', filteredRequests[0])

  return (
    <div className=" space-y-6">
      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Schedule Demo</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Schedule Demo</h1>
          </div>
          <Button
            onClick={() => setShowStatsEditor(true)}
            className="bg-primary-600 hover:bg-primary-700"
          >
            Edit Stats
          </Button>
        </div>
      </div>

      {/* Stats Editor Modal */}
      {showStatsEditor && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 px-4 " style={{margin:"0px"}}>
          <div className="bg-background rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-foreground">Update Statistics</h2>
              <button
                onClick={() => setShowStatsEditor(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <X size={20} className="text-gray-500 dark:text-gray-400" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg mb-4 border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">ℹ️ Info</p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Events, Companies, and Customers are calculated dynamically from the database and cannot be manually edited.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Events Managed (Dynamic)</label>
                <Input
                  type="number"
                  value={stats.eventsManaged}
                  disabled
                  className="w-full bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Active Companies (Dynamic)</label>
                <Input
                  type="number"
                  value={stats.activeCompanies}
                  disabled
                  className="w-full bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Happy Customers (Dynamic)</label>
                <Input
                  type="number"
                  value={stats.happyCustomers}
                  disabled
                  className="w-full bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Uptime (Editable)</label>
                <Input
                  value={stats.uptime}
                  onChange={(e) => setStats({...stats, uptime: e.target.value})}
                  className="w-full"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleStatsUpdate}
                  className="flex-1 bg-primary-600 hover:bg-primary-700"
                >
                  Update Stats
                </Button>
                <Button
                  onClick={() => setShowStatsEditor(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Requests</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{demoRequests.length}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Scheduled</p>
                <p className="text-2xl font-bold text-blue-600">{scheduledCount}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-2xl font-bold text-primary">{completedCount}</p>
              </div>
              <Check className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by name, email, or company..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Requests List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Demo Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No demo requests found</h3>
                    <p className="text-gray-500">
                      {searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' 
                        ? 'Try adjusting your filters or search terms' 
                        : 'No demo requests have been submitted yet'}
                    </p>
                  </div>
                ) : (
                  filteredRequests.map(request => (
                  <div
                    key={request._id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedRequest?._id === request._id
                        ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:border-gray-600 dark:hover:bg-gray-800'
                    }`}
                    onClick={() => setSelectedRequest(request)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-gray-900 dark:text-foreground">{request.userName}</h3>
                          <Badge className={getStatusColor(request.status)}>
                            {request.status}
                          </Badge>
                          <Badge className={getPriorityColor(request.priority)}>
                            {request.priority}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            {request.email}
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            {request.phone}
                          </div>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-2 line-clamp-2">
                          {request.description}
                        </p>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedRequest(request)
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteRequest(request._id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Request Details */}
        <div className="lg:col-span-1">
          {selectedRequest ? (
            <Card>
              <CardHeader>
                <CardTitle>Request Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-foreground mb-2">{selectedRequest.userName}</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                      <span>{selectedRequest.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                      <span>{selectedRequest.phone}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 dark:text-foreground mb-2">Description</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{selectedRequest.description}</p>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 dark:text-foreground mb-2">Status & Priority</h4>
                  <div className="flex gap-2">
                    <Badge className={getStatusColor(selectedRequest.status)}>
                      {selectedRequest.status}
                    </Badge>
                    <Badge className={getPriorityColor(selectedRequest.priority)}>
                      {selectedRequest.priority}
                    </Badge>
                  </div>
                </div>

                {selectedRequest.date && (
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-foreground mb-2">Preferred Date</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {new Date(selectedRequest.date).toLocaleDateString()}
                    </p>
                  </div>
                )}

                {selectedRequest.scheduledDate && (
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-foreground mb-2">Scheduled Time</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {selectedRequest.scheduledDate} at {selectedRequest.scheduledTime}
                    </p>
                  </div>
                )}

                {selectedRequest.assignedTo && (
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-foreground mb-2">Assigned To</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{selectedRequest.assignedTo}</p>
                  </div>
                )}

                {selectedRequest.notes && (
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-foreground mb-2">Notes</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{selectedRequest.notes}</p>
                  </div>
                )}

                <div className="pt-4 space-y-2">
                  {selectedRequest.status === 'pending' && (
                    <Button
                      className="w-full"
                      onClick={() => updateRequestStatus(selectedRequest._id, 'scheduled')}
                    >
                      Schedule Demo
                    </Button>
                  )}
                  {selectedRequest.status === 'scheduled' && (
                    <Button
                      className="w-full"
                      onClick={() => updateRequestStatus(selectedRequest._id, 'completed')}
                    >
                      Mark as Completed
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => updateRequestStatus(selectedRequest._id, 'cancelled')}
                  >
                    Cancel Request
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-gray-500 dark:text-gray-400">
                Select a request to view details
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
