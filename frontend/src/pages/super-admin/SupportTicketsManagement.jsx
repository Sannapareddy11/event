import { useState, useEffect } from 'react'
import { Search, Download, Grid, Send, Eye, Edit, Trash2, AlertCircle, CheckCircle, Clock, User, Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/dashboard/StatusBadge'
import { useRole } from '@/contexts/RoleContext'
import { useToast } from '@/hooks/use-toast'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Link } from 'react-router-dom'
import { supportTicketsAPI } from '@/lib/api'

export default function SupportTicketsManagement() {
  const { role } = useRole()
  const { toast } = useToast()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [replyText, setReplyText] = useState('')
  const [showReplyForm, setShowReplyForm] = useState(false)

  // Fetch tickets from backend
  const fetchTickets = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (priorityFilter !== 'all') params.append('priority', priorityFilter)
      if (searchTerm) params.append('search', searchTerm)

      const data = await supportTicketsAPI.getAll(params.toString())
      // Transform backend data to match frontend structure
      const transformedData = data.map(ticket => ({
        id: ticket.ticketId,
        _id: ticket._id,
        title: ticket.issueTitle,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        createdBy: ticket.createdBy?.name || 'Unknown',
        tenantName: ticket.tenant,
        email: ticket.createdBy?.email || '',
        replies: ticket.replies || [],
        category: ticket.category,
        assignedTo: ticket.assignedTo
      }))
      setTickets(transformedData)
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to load tickets", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTickets()
  }, [statusFilter, priorityFilter])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTickets()
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const filteredTickets = tickets // Filtering is now server-side

  const updateTicketStatus = async (ticketId, newStatus) => {
    try {
      // Use MongoDB _id for API call
      const ticket = tickets.find(t => t.id === ticketId)
      if (!ticket) return

      await supportTicketsAPI.update(ticket._id, { status: newStatus })
      toast({ title: "Success", description: "Ticket status updated" })
      await fetchTickets()
      setSelectedTicket(prev => prev?.id === ticketId ? { ...prev, status: newStatus } : prev)
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to update status", variant: "destructive" })
    }
  }

  const addReply = async (ticketId) => {
    if (!replyText.trim()) return

    try {
      // Use MongoDB _id for API call
      const ticket = tickets.find(t => t.id === ticketId)
      if (!ticket) return

      await supportTicketsAPI.addReply(ticket._id, { message: replyText })
      toast({ title: "Success", description: "Reply added" })
      setReplyText('')
      setShowReplyForm(false)
      await fetchTickets()
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to add reply", variant: "destructive" })
    }
  }

  const deleteTicket = async (ticketId) => {
    try {
      // Use MongoDB _id for API call
      const ticket = tickets.find(t => t.id === ticketId)
      if (!ticket) return

      await supportTicketsAPI.delete(ticket._id)
      toast({ title: "Success", description: "Ticket deleted" })
      setSelectedTicket(null)
      await fetchTickets()
    } catch (err) {
      toast({ title: "Error", description: err.message || "Failed to delete ticket", variant: "destructive" })
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white dark:bg-red-800 dark:text-red-100'
      case 'urgent': return 'bg-red-500 text-white dark:bg-red-700 dark:text-red-100'
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
      case 'medium': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800'
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  const getPriorityLabel = (priority) => {
    const labels = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent', critical: 'Critical' }
    return labels[priority] || priority
  }

  const openTicketsCount = tickets.filter(t => t.status === 'open').length
  const inProgressTicketsCount = tickets.filter(t => t.status === 'in_progress').length
  const closedTicketsCount = tickets.filter(t => t.status === 'closed').length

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
                  <BreadcrumbPage>Support Tickets Management</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Support Tickets Management</h1>
          </div>
            <div className="flex items-center gap-2">
              
            </div>
          </div>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Total Tickets</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{tickets.length}</p>
              </div>
              <User className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Open</p>
                <p className="text-lg sm:text-2xl font-bold text-red-600">{openTicketsCount}</p>
              </div>
              <AlertCircle className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">In Progress</p>
                <p className="text-lg sm:text-2xl font-bold text-blue-600">{inProgressTicketsCount}</p>
              </div>
              <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Closed</p>
                <p className="text-lg sm:text-2xl font-bold text-primary">{closedTicketsCount}</p>
              </div>
              <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-primary flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by ID, tenant, title, status..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full"
                />
              </div>
            </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="All Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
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
        {/* Tickets List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>All Tickets</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8 text-gray-500">
                    Loading tickets...
                  </div>
                ) : filteredTickets.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No tickets found matching your criteria.
                  </div>
                ) : (
                  filteredTickets.map(ticket => (
                    <div
                      key={ticket.id}
                      className={`p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedTicket?.id === ticket.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-400'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:border-gray-600 dark:hover:bg-gray-800/50'
                      }`}
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <div className="flex flex-col space-y-3">
                        {/* Header with ID and Title */}
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="font-mono text-xs sm:text-sm font-medium text-gray-600">
                                {ticket.id}
                              </span>
                              <h3 className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-1">
                                {ticket.title}
                              </h3>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <StatusBadge status={ticket.status} />
                              <Badge className={`${getPriorityColor(ticket.priority)} text-xs`}
                                title={getPriorityLabel(ticket.priority)}>
                                {getPriorityLabel(ticket.priority)}
                              </Badge>
                            </div>
                          </div>
                          {/* Action Buttons - Mobile Optimized */}
                          <div className="flex gap-1.5 sm:gap-2 ml-0 sm:ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 sm:h-9 sm:w-9 p-0"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedTicket(ticket)
                              }}
                            >
                              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 sm:h-9 sm:w-9 p-0 text-red-600 hover:text-red-700 hover:border-red-300"
                              onClick={(e) => {
                                e.stopPropagation()
                                deleteTicket(ticket.id)
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                          </div>
                        </div>
                        
                        {/* Description */}
                        <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">
                          {ticket.description}
                        </p>
                        
                        {/* Footer Info */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-gray-500">
                          <span className="truncate">Tenant: {ticket.tenantName}</span>
                          <span className="truncate hidden sm:inline">Email: {ticket.email}</span>
                          <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {/* Pagination */}
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
                <span className="text-sm text-gray-600">
                  Showing 1-{filteredTickets.length} of {filteredTickets.length}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ticket Details */}
        <div className="lg:col-span-1">
          {selectedTicket ? (
            <Card className="h-fit lg:sticky lg:top-4">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Ticket Details</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:border-red-300 hover:bg-red-50"
                    onClick={() => deleteTicket(selectedTicket.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm sm:text-base">{selectedTicket.title}</h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <StatusBadge status={selectedTicket.status} />
                    <Badge className={`${getPriorityColor(selectedTicket.priority)} text-xs`}
                      style={{ marginTop: '2px' }}>
                      {getPriorityLabel(selectedTicket.priority)}
                    </Badge>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Description</h4>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{selectedTicket.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1 text-xs sm:text-sm">Created By</h4>
                    <p className="text-xs sm:text-sm text-gray-600 truncate">{selectedTicket.createdBy}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1 text-xs sm:text-sm">Tenant</h4>
                    <p className="text-xs sm:text-sm text-gray-600 truncate">{selectedTicket.tenantName}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1 text-xs sm:text-sm">Email</h4>
                    <p className="text-xs sm:text-sm text-gray-600 truncate">{selectedTicket.email}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1 text-xs sm:text-sm">Created</h4>
                    <p className="text-xs sm:text-sm text-gray-600">
                      {new Date(selectedTicket.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Status Update Actions */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Update Status</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedTicket.status !== 'open' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateTicketStatus(selectedTicket.id, 'open')}
                        className="text-xs h-8"
                      >
                        Reopen
                      </Button>
                    )}
                    {selectedTicket.status !== 'in_progress' && (
                      <Button
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-xs h-8"
                        onClick={() => updateTicketStatus(selectedTicket.id, 'in_progress')}
                      >
                        In Progress
                      </Button>
                    )}
                    {selectedTicket.status !== 'closed' && (
                      <Button
                        size="sm"
                        className="bg-primary hover:bg-primary/90 text-xs h-8"
                        onClick={() => updateTicketStatus(selectedTicket.id, 'closed')}
                      >
                        Close
                      </Button>
                    )}
                  </div>
                </div>

                {/* Replies Section */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3 text-sm">Replies</h4>
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {(!selectedTicket.replies || selectedTicket.replies.length === 0) ? (
                      <p className="text-xs text-gray-500 italic">No replies yet</p>
                    ) : (
                      selectedTicket.replies.map((reply, idx) => {
                        const authorName = reply.createdBy || 'Unknown'
                        const isAdminReply = reply.isAdmin
                        return (
                          <div
                            key={reply.id || idx}
                            className={`p-3 rounded-lg ${
                              isAdminReply
                                ? 'bg-blue-50 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-800'
                                : 'bg-gray-50 border border-gray-200 dark:bg-gray-800/50 dark:border-gray-700'
                            }`}
                          >
                            {/* Author + timestamp row */}
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-xs sm:text-sm text-gray-900 truncate">
                                  {authorName}
                                </span>
                                {isAdminReply && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                    Super Admin
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] sm:text-xs text-gray-500 flex-shrink-0">
                                {new Date(reply.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {/* Reply message content */}
                            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                              {reply.message}
                            </p>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Reply Form */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Add Reply</h4>
                  <div className="space-y-3">
                    <Textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply here..."
                      rows={3}
                      className="w-full text-xs sm:text-sm"
                    />
                    <Button
                      onClick={() => addReply(selectedTicket.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm h-8 sm:h-9"
                      disabled={!replyText.trim()}
                    >
                      <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2" />
                      Send Reply
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-fit lg:sticky lg:top-4">
              <CardContent className="p-6 text-center text-gray-500">
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                    <User className="h-6 w-6 text-gray-400" />
                  </div>
                  <p className="text-sm">Select a ticket to view details</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
