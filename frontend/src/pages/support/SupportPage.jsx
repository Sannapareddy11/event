import { useState, useEffect } from 'react'
import { Send, Plus, AlertCircle, CheckCircle, Clock, Edit2, Trash2, User as UserIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { useRole } from '@/contexts/RoleContext'
import { useToast } from '@/hooks/use-toast'
import { Link } from 'react-router-dom'
import { supportTicketsAPI } from '@/lib/api'

export default function SupportPage() {
  const { role } = useRole()
  const { toast } = useToast()

  // Form / modals
  const [showForm, setShowForm] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [editingTicket, setEditingTicket] = useState(null)
  const [formData, setFormData] = useState({ issueTitle: '', description: '', priority: 'medium', category: 'Technical' })

  // Data
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Reply modal
  const [viewingRepliesFor, setViewingRepliesFor] = useState(null)
  const [replyText, setReplyText] = useState('')
  const handleViewReplies = (ticket) => { setReplyText(''); setViewingRepliesFor(ticket) }
  const handleCloseReplies = () => { setReplyText(''); setViewingRepliesFor(null) }

  // ── Fetch ───────────────────────────────────────────────────
  const fetchTickets = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.append('status', statusFilter)
      if (searchTerm) params.append('search', searchTerm)
      const data = await supportTicketsAPI.getAll(params.toString())
      setTickets(data.map(t => ({
        id: t._id, ticketId: t.ticketId, title: t.issueTitle,
        description: t.description, status: t.status, priority: t.priority,
        category: t.category, createdAt: t.createdAt, updatedAt: t.updatedAt,
        createdBy: t.createdBy?.name || 'Unknown',
        replies: Array.isArray(t.replies) ? t.replies : [],
      })))
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed to load tickets', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { fetchTickets() }, [statusFilter])
  useEffect(() => {
    const t = setTimeout(fetchTickets, 500); return () => clearTimeout(t)
  }, [searchTerm])

  // ── CRUD ────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await supportTicketsAPI.create({ issueTitle: formData.issueTitle, description: formData.description, priority: formData.priority, category: formData.category, status: 'open' })
      toast({ title: 'Success', description: 'Ticket created', style: { backgroundColor: 'rgb(23,107,105)', color: 'white' } })
      setShowForm(false); setFormData({ issueTitle: '', description: '', priority: 'medium', category: 'Technical' }); await fetchTickets()
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed', variant: 'destructive' })
    }
  }

  const handleEdit = (ticket) => {
    setEditingTicket(ticket)
    setFormData({ issueTitle: ticket.title, description: ticket.description, priority: ticket.priority, category: ticket.category || 'Technical' })
    setShowEditForm(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    try {
      await supportTicketsAPI.update(editingTicket.id, { issueTitle: formData.issueTitle, description: formData.description, priority: formData.priority, category: formData.category })
      toast({ title: 'Success', description: 'Ticket updated', style: { backgroundColor: 'rgb(23,107,105)', color: 'white' } })
      setShowEditForm(false); setEditingTicket(null); setFormData({ issueTitle: '', description: '', priority: 'medium', category: 'Technical' }); await fetchTickets()
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed', variant: 'destructive' })
    }
  }

  const handleDelete = async (ticketId) => {
    if (!window.confirm('Delete this ticket?')) return
    try {
      await supportTicketsAPI.delete(ticketId)
      toast({ title: 'Deleted', description: 'Ticket removed.', style: { backgroundColor: 'rgb(23,107,105)', color: 'white' } })
      setViewingRepliesFor(prev => prev?.id === ticketId ? null : prev)
      await fetchTickets()
    } catch (err) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    }
  }

  // ── Add reply (company-admin user replies to their own ticket) ─
  const handleAddReply = async () => {
    if (!replyText.trim() || !viewingRepliesFor || !viewingRepliesFor.id) return
    try {
      const ticketId = viewingRepliesFor.id
      await supportTicketsAPI.addReply(ticketId, { message: replyText.trim() })
      const qs = new URLSearchParams()
      if (statusFilter !== 'all') qs.append('status', statusFilter)
      if (searchTerm) qs.append('search', searchTerm)
      const freshData = await supportTicketsAPI.getAll(qs.toString())
      const fresh = freshData.map(t => ({ id: t._id, ticketId: t.ticketId, title: t.issueTitle, description: t.description, status: t.status, priority: t.priority, category: t.category, createdAt: t.createdAt, updatedAt: t.updatedAt, createdBy: t.createdBy?.name || 'Unknown', replies: Array.isArray(t.replies) ? t.replies : [] }))
      setTickets(fresh)
      setViewingRepliesFor(fresh.find(t => t.id === ticketId) || null)
      setReplyText('')
    } catch (err) {
      toast({ title: 'Error', description: err.message || 'Failed to add reply', variant: 'destructive' })
    }
  }

  // ── Helpers ─────────────────────────────────────────────────
  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
      case 'in_progress': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
      case 'closed': return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
      default: return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300'
    }
  }
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white'
      case 'urgent': return 'bg-red-500 text-white'
      case 'high': return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
      case 'medium': return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300'
      case 'low': return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
      default: return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300'
    }
  }
  const getPriorityLabel = (p) => ({ low:'Low', medium:'Medium', high:'High', urgent:'Urgent', critical:'Critical' }[p] || p)
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—'

  const openCnt     = tickets.filter(t => t.status === 'open').length
  const progressCnt = tickets.filter(t => t.status === 'in_progress').length
  const closedCnt   = tickets.filter(t => t.status === 'closed').length

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem><BreadcrumbPage>Support Tickets</BreadcrumbPage></BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-3xl font-bold text-gray-900 dark:text-foreground">Support Tickets</h1>
              <p className="text-gray-600 dark:text-muted-foreground mt-1">
                {role === 'admin' ? 'Manage your company support tickets' : role === 'staff' || role === 'manager' ? 'View and manage support tickets' : 'Manage your support tickets'}
              </p>
            </div>
            <Button onClick={() => setShowForm(true)} className="bg-primary hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-2" />New Ticket
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card><CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div><p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-muted-foreground truncate">Open Tickets</p><p className="text-xl sm:text-2xl font-bold text-red-600">{openCnt}</p></div>
            <AlertCircle className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 flex-shrink-0 ml-2" />
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div><p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-muted-foreground truncate">In Progress</p><p className="text-xl sm:text-2xl font-bold text-blue-600">{progressCnt}</p></div>
            <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0 ml-2" />
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div><p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-muted-foreground truncate">Closed Tickets</p><p className="text-xl sm:text-2xl font-bold text-primary">{closedCnt}</p></div>
            <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-primary flex-shrink-0 ml-2" />
          </div>
        </CardContent></Card>
      </div>

      {/* Search + Filter */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="flex-1">
              <Input placeholder="Search by ID, title, or description..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full text-sm sm:text-base" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48 text-sm sm:text-base">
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
          </div>
        </CardContent>
      </Card>

      {/* ── TICKET LIST ─────────────────────────────────────────────────── */}
      <Card className="w-full">
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <CardTitle>Your Support Tickets</CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          <div className="space-y-3">
{loading ? (
               <div className="text-center py-8 text-gray-500 dark:text-muted-foreground">Loading tickets…</div>
             ) : tickets.length === 0 ? (
               <div className="text-center py-8 text-gray-500 dark:text-muted-foreground">
                 No tickets found matching your criteria.
               </div>
             ) : (
              tickets.map(ticket => (
<div key={ticket.id} className="p-3 sm:p-4 border border-gray-200 dark:border-border rounded-lg hover:bg-gray-50 dark:hover:bg-accent/10 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className="font-mono text-xs sm:text-sm font-medium text-gray-600 dark:text-muted-foreground truncate">{ticket.ticketId}</span>
                            <h3 className="font-semibold text-gray-900 dark:text-card-foreground text-sm sm:text-base truncate">{ticket.title}</h3>
                          </div>
                          <div className="flex flex-wrap gap-1 sm:gap-2 mb-2">
                            <Badge className={`${getStatusColor(ticket.status)} text-xs`}>
                              <span className="capitalize">{ticket.status.replace('_',' ')}</span>
                            </Badge>
                            <Badge className={`${getPriorityColor(ticket.priority)} text-xs`} title={getPriorityLabel(ticket.priority)}>
                              {getPriorityLabel(ticket.priority)}
                            </Badge>
                            <Badge className="text-xs bg-gray-100 dark:bg-secondary text-gray-700 dark:text-secondary-foreground">{ticket.category}</Badge>
                          </div>
                          <p className="text-xs sm:text-sm text-gray-600 dark:text-muted-foreground mb-2 line-clamp-2">{ticket.description}</p>
                          <div className="flex flex-wrap gap-2 sm:gap-4 text-xs text-gray-500 dark:text-muted-foreground">
                            <span>Created: {fmtDate(ticket.createdAt)}</span>
                            <span>Updated: {fmtDate(ticket.updatedAt)}</span>
                            <span>By: {ticket.createdBy}</span>
                            <span><strong>{ticket.replies.length}</strong> {ticket.replies.length === 1 ? 'reply' : 'replies'}</span>
                          </div>
                        </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:ml-4">
                      <Button size="sm" variant="default" onClick={() => handleViewReplies(ticket)} className="bg-blue-600 hover:bg-blue-700 text-white h-8 px-3 text-xs">
                        Replies
                      </Button>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={e => { e.stopPropagation(); handleEdit(ticket) }} className="h-8 w-8 sm:h-auto sm:w-auto sm:px-3">
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={e => { e.stopPropagation(); handleDelete(ticket.id) }} className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 w-8 sm:h-auto sm:w-auto sm:px-3">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── NEW TICKET MODAL ────────────────────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6">
          <div className="bg-white dark:bg-card rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] sm:max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-border">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-card-foreground">Create New Ticket</h2>
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>×</Button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Title <span className="text-red-500">*</span></label>
                <Input value={formData.issueTitle} onChange={e => setFormData(p => ({ ...p, issueTitle: e.target.value }))} placeholder="Brief description of the issue" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Category <span className="text-red-500">*</span></label>
                <Select value={formData.category} onValueChange={v => setFormData(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Technical">Technical</SelectItem>
                    <SelectItem value="Billing">Billing</SelectItem>
                    <SelectItem value="Access">Access</SelectItem>
                    <SelectItem value="Performance">Performance</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Priority <span className="text-red-500">*</span></label>
                <Select value={formData.priority} onValueChange={v => setFormData(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Description <span className="text-red-500">*</span></label>
                <Textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} placeholder="Detailed description of the issue" rows={5} />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700"><Send className="h-4 w-4 mr-2" />Submit Ticket</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT TICKET MODAL ──────────────────────────────────────────── */}
      {showEditForm && editingTicket && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6">
          <div className="bg-white dark:bg-card rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] sm:max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-border">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-card-foreground">Edit Ticket</h2>
              <Button variant="outline" size="sm" onClick={() => { setShowEditForm(false); setEditingTicket(null); setFormData({ issueTitle: '', description: '', priority: 'medium', category: 'Technical' }) }}>×</Button>
            </div>
            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Title <span className="text-red-500">*</span></label>
                <Input value={formData.issueTitle} onChange={e => setFormData(p => ({ ...p, issueTitle: e.target.value }))} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Category <span className="text-red-500">*</span></label>
                <Select value={formData.category} onValueChange={v => setFormData(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Technical">Technical</SelectItem>
                    <SelectItem value="Billing">Billing</SelectItem>
                    <SelectItem value="Access">Access</SelectItem>
                    <SelectItem value="Performance">Performance</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Priority <span className="text-red-500">*</span></label>
                <Select value={formData.priority} onValueChange={v => setFormData(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-muted-foreground mb-2">Description <span className="text-red-500">*</span></label>
                <Textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} rows={5} required />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowEditForm(false); setEditingTicket(null); setFormData({ issueTitle: '', description: '', priority: 'medium', category: 'Technical' }) }}>Cancel</Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700"><Send className="h-4 w-4 mr-2" />Update Ticket</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── REPLIES MODAL ──────────────────────────────────────────────── */}
      {viewingRepliesFor && (
        <div className="fixed inset-0 bg-black/60 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={handleCloseReplies}>
          <div className="bg-white dark:bg-card rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Modal header */}
            <div className="flex items-start justify-between p-5 border-b border-gray-100 dark:border-border">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold">{viewingRepliesFor.ticketId}</span>
                  <Badge className={`${getStatusColor(viewingRepliesFor.status)} text-xs`}>
                    <span className="capitalize">{viewingRepliesFor.status.replace('_',' ')}</span>
                  </Badge>
                  <Badge className={`${getPriorityColor(viewingRepliesFor.priority)} text-xs`}>{getPriorityLabel(viewingRepliesFor.priority)}</Badge>
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-card-foreground text-base line-clamp-2">{viewingRepliesFor.title}</h3>
                <p className="text-xs text-gray-500 dark:text-muted-foreground mt-0.5">By {viewingRepliesFor.createdBy} · {fmtDate(viewingRepliesFor.createdAt)}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCloseReplies} className="h-8 w-8 flex-shrink-0 ml-2">&times;</Button>
            </div>

            {/* Replies list */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {viewingRepliesFor.replies.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                    <UserIcon className="h-5 w-5 text-blue-400 dark:text-blue-400" />
                  </div>
                  <p className="text-sm text-gray-500 dark:text-muted-foreground font-medium">No replies yet</p>
                  <p className="text-xs text-gray-400 dark:text-muted-foreground">Be the first to reply to this ticket.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {viewingRepliesFor.replies.map((reply, idx) => {
                    const authorName = typeof reply.createdBy === 'string'
                      ? reply.createdBy
                      : reply.createdBy?.name || 'Unknown'
                    const isAdminReply = Boolean(reply.isAdmin)
                    return (
                      <div key={reply._id || reply.id || idx} className="flex gap-3">
                        {/* Avatar */}
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          isAdminReply
                            ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                        }`}>
                          {authorName.charAt(0).toUpperCase()}
                        </div>

                        {/* Bubble */}
                        <div className={`max-w-[80%] px-4 py-3 rounded-2xl shadow-sm ${
                          isAdminReply
                            ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-tl-md'
                            : 'bg-blue-600 text-white rounded-tr-md'
                        }`}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-semibold ${isAdminReply ? 'text-blue-800 dark:text-blue-300' : 'text-blue-100'}`}>
                              {authorName}
                            </span>
                            {isAdminReply && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600 dark:bg-blue-500 text-white tracking-wide">SUPER ADMIN</span>
                            )}
                            <span className={`text-[10px] ml-auto flex-shrink-0 ${isAdminReply ? 'text-gray-400 dark:text-muted-foreground' : 'text-blue-200'}`}>
                              {new Date(reply.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className={`text-sm leading-relaxed break-words whitespace-pre-wrap ${isAdminReply ? 'text-gray-700 dark:text-gray-300' : 'text-white'}`}>
                            {reply.message}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>


          </div>
        </div>
      )}
    </div>
  )
}
