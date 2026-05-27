import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { eventsAPI } from "@/lib/api";
import { Search, MoreHorizontal, X, Eye, Trash2, ChevronLeft, ChevronRight, Plus, Filter, Grid, List, Download } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AllEvents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [eventList, setEventList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [viewMode, setViewMode] = useState('list'); // 'grid' or 'list'
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'upcoming', 'ongoing', 'completed'
    const [showFilters, setShowFilters] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    name: '',
    type: '',
    date: '',
    location: '',
    client: '',
    budget: '',
    description: '',
    guests: '',
    duration: '',
    status: 'upcoming'
  });
  const [formErrors, setFormErrors] = useState({});

  // Fetch events from backend
  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const data = await eventsAPI.getAll();
      setEventList(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch events",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const safeStringRender = (value) => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return value.toString();
  if (typeof value === 'object' && value !== null) {
    return value.name || value.title || JSON.stringify(value);
  }
  return 'N/A';
};

  const getCreatorDisplayName = (event) => {
    const u = event?.createdBy;
    if (!u) return event?.tenantName || event?.company?.name || "N/A";

    // For company/individual admins we store display name in different fields.
    if (u.type === "company") return u.company?.name || u.name || u.ownerName || "N/A";
    return u.ownerName || u.company?.name || u.name || "N/A";
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();;

  const handleView = (event) => {
    setViewingEvent(event);
    setViewModalOpen(true);
  };

  const handleAddEvent = () => {
    setFormErrors({});
    setFormData({
      title: '',
      name: '',
      type: '',
      date: '',
      location: '',
      client: '',
      budget: '',
      description: '',
      guests: '',
      duration: '',
      status: 'upcoming'
    });
    setAddModalOpen(true);
  };

  const handleEventCreate = async (e) => {
    e.preventDefault();
    
    // Validate form
    const errors = validateEventForm(formData);
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    
    // Clear any previous errors
    setFormErrors({});
    
    try {
      setLoading(true);
      
      // Get current user info from localStorage
      const token = localStorage.getItem('token');
      let currentUser = null;
      let userCompany = 'Super Admin';
      
      if (token) {
        try {
          // Decode JWT token to get user info
          const tokenParts = token.split('.');
          if (tokenParts.length === 3) {
            const payload = JSON.parse(atob(tokenParts[1]));
            currentUser = payload;
            userCompany = currentUser.company?.name || currentUser.name || currentUser.email || 'Super Admin';
            
            // Debug: Log what we found
          }
        } catch (error) {
          // Fallback: Try to get user info from a simple approach
          userCompany = 'Super Admin Company';
        }
      }
      
      // Prepare data for backend API
      const eventData = {
        title: formData.title || formData.name,
        name: formData.name || formData.title,
        type: formData.type || 'conference',
        date: formData.date,
        location: formData.location,
        client: formData.client,
        budget: formData.budget ? parseFloat(formData.budget) : 0,
        description: formData.description,
        guests: formData.guests ? parseInt(formData.guests) : 0,
        duration: formData.duration,
        status: formData.status,
        // Add tenant/company information
        tenantName: userCompany,
        createdBy: currentUser?.id || currentUser?._id,
        // Include company details
        company: {
          name: userCompany,
          id: currentUser?.id || currentUser?._id
        }
      };
      
      // Call backend API to create event
      await eventsAPI.create(eventData);
      
      // Refresh the events list
      await fetchEvents();
      
      // Show success message
      toast({ 
        title: "✅ Event Created", 
        description: `Event "${formData.title || formData.name}" has been created successfully.`,
        variant: "success"
      });
      
      // Close modal and reset
      setAddModalOpen(false);
      setFormData({
        title: '',
        name: '',
        type: '',
        date: '',
        location: '',
        client: '',
        budget: '',
        description: '',
        guests: '',
        duration: '',
        status: 'upcoming'
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to create event",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormErrors({});
    
    // Handle date conversion for form
    const eventDate = event.date || event.startDate || '';
    const formattedDate = eventDate ? new Date(eventDate).toISOString().split('T')[0] : '';
    
    setFormData({
      name: event.name || event.title || '',
      location: event.location || '',
      date: formattedDate,
      status: event.status || 'upcoming'
    });
    setEditModalOpen(true);
  };

  const validateEventForm = (data) => {
    const errors = {};
    
    if (!data.name?.trim() && !data.title?.trim()) {
      errors.name = "Event name is required";
    } else if ((data.name?.trim().length < 2) && (data.title?.trim().length < 2)) {
      errors.name = "Event name must be at least 2 characters";
    }
    
    if (!data.location?.trim()) {
      errors.location = "Location is required";
    } else if (data.location?.trim().length < 2) {
      errors.location = "Location must be at least 2 characters";
    }
    
    if (!data.date?.trim()) {
      errors.date = "Date is required";
    }
    
    if (!data.status) {
      errors.status = "Status is required";
    }
    
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setFormErrors(prev => ({
      ...prev,
      [name]: undefined
    }));
  };

  const handleEventUpdate = async (e) => {
    e.preventDefault();
    
    // Validate form
    const errors = validateEventForm(formData);
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    
    // Clear any previous errors
    setFormErrors({});
    
    try {
      setLoading(true);
      
      // Prepare data for backend API
      const eventData = {
        title: formData.name,
        name: formData.name,
        location: formData.location,
        date: formData.date,
        startDate: formData.date,
        status: formData.status
      };
      
      // Call backend API to update event
      await eventsAPI.update(editingEvent._id || editingEvent.id, eventData);
      
      // Refresh the events list
      await fetchEvents();
      
      // Show success message
      toast({ 
        title: "✅ Event Updated", 
        description: `Event "${formData.name}" has been updated successfully.`,
        variant: "success"
      });
      
      // Close modal and reset
      setEditModalOpen(false);
      setEditingEvent(null);
      setFormData({
        name: '',
        location: '',
        date: '',
        status: 'upcoming'
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to update event",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (event) => {
    if (window.confirm(`Are you sure you want to delete event "${event.name || event.title}"? This will only delete the event and will NOT affect the company or individual who created it.`)) {
      try {
        setLoading(true);
        
        // Call backend API to delete event
        await eventsAPI.delete(event._id || event.id);
        
        // Refresh the events list
        await fetchEvents();
        
        toast({ 
          title: "✅ Event Deleted", 
          description: `Event "${event.name || event.title}" has been deleted successfully. The creator's account remains unaffected.`,
          variant: "success"
        });
      } catch (error) {
        toast({
          title: "Error",
          description: error.message || "Failed to delete event",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    }
  };

  const filteredEvents = eventList.filter((e) => {
    // Apply status filter
    if (filterStatus !== 'all' && e.status !== filterStatus) {
      return false;
    }
    
    // Apply search filter
    if (normalizedSearch) {
      const haystack = [
        e._id || e.id,
        e.name || e.title,
        e.tenantName || e.company?.name || e.createdBy?.name,
        e.location,
        e.date || e.startDate,
        e.client || e.clientName || (e.organizer?.name),
        e.status,
        e.createdAt || e.startDate,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedSearch);
    }
    
    return true;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedEvents = filteredEvents.slice(indexOfFirstItem, indexOfLastItem);

  // Debug pagination

  // Reset to first page when search changes
  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  // Pagination functions
  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Export functionality
  const handleExport = () => {
    try {
      const filteredData = eventList.filter(e => {
        // Apply the same filters as the display
        if (filterStatus !== 'all' && e.status !== filterStatus) {
          return false;
        }
        if (normalizedSearch) {
          const haystack = [
            e._id || e.id,
            e.name || e.title,
            e.tenantName || e.company?.name || e.createdBy?.name,
            e.location,
            e.date || e.startDate,
            e.client || e.clientName || (e.organizer?.name),
            e.status,
            e.createdAt || e.startDate,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(normalizedSearch);
        }
        return true;
      });
      
      if (filteredData.length === 0) {
        toast({
          title: "No Data",
          description: "No events to export",
          variant: "destructive"
        });
        return;
      }
      
      const csvContent = [
        'ID,Event Name,Type,Location,Client,Status,Start Date,End Date,Budget,Created By,Created Date',
        ...filteredData.map(e => [
          e._id || e.id || '',
          e.name || e.title || '',
          e.type || '',
          e.location || '',
          e.client || '',
          e.status || '',
          e.date || e.startDate || '',
          e.endDate || '',
          e.budget || '',
          getCreatorDisplayName(e) || '',
          e.createdAt || e.startDate || ''
        ].join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', 'events_export.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Export Successful",
        description: "Events data has been exported to CSV",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export events data",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link to="/super-admin">Super Admin</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>All Events</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold break-words">All Events</h1>
            </div>
          </div>
        </div>
      </div>
      
      <Card className="w-full">
        <CardHeader className="pb-3 px-3 sm:px-4 md:px-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-start sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center w-full">
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search events..."
                  className="pl-8 h-9 text-xs sm:text-sm"
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <select 
                  value={filterStatus} 
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-32 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm sm:w-40"
                >
                  <option value="all">All Status</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="active">Active</option>

                </select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}>
                {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 md:px-6">
          {/* Mobile scroll container with proper margins */}
          {viewMode === 'list' ? (
            <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
              <div className="min-w-[320px] sm:min-w-full">
                <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b sticky top-0 bg-card z-10">
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">ID</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Event Name</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden xs:table-cell">Creator</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden sm:table-cell">Location</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden md:table-cell">Start Date</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden lg:table-cell">End Date</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap hidden 2xl:table-cell">Organizer</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap">Status</th>
                    <th className="text-left py-2 px-2 sm:px-3 font-medium text-muted-foreground whitespace-nowrap text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedEvents.map(e => (
                    <tr key={e._id || e.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-2 px-2 sm:px-3 font-mono text-xs">{e._id || e.id ? (e._id || e.id).slice(-6) : e.id}</td>
                      <td className="py-2 px-2 sm:px-3 font-medium max-w-[120px] xs:max-w-[150px] sm:max-w-none truncate">
                        <span className="block" title={safeStringRender(e.name || e.title)}>{safeStringRender(e.name || e.title)}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden xs:table-cell max-w-[100px] truncate">
                        <span className="block" title={safeStringRender(e.tenantName || e.company?.name || e.createdBy?.name || 'N/A')}>
                          {safeStringRender(e.tenantName || e.company?.name || e.createdBy?.name || 'N/A')}
                        </span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden sm:table-cell max-w-[100px] truncate">
                        <span className="block" title={safeStringRender(e.location)}>{safeStringRender(e.location)}</span>
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden md:table-cell text-xs whitespace-nowrap">
                        {e.date || e.startDate ? new Date(e.date || e.startDate).toLocaleDateString('en-IN') : 'N/A'}
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden lg:table-cell text-xs whitespace-nowrap">
                        {e.endDate ? new Date(e.endDate).toLocaleDateString('en-IN') : 'Not specified'}
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden 2xl:table-cell max-w-[100px] truncate">
                        <span className="block" title={safeStringRender(e.client || e.clientName || (e.organizer?.name) || e.createdBy?.name || 'N/A')}>
                          {safeStringRender(getCreatorDisplayName(e))}
                        </span>
                      </td>
                      <td className="py-2 px-2 sm:px-3"><StatusBadge status={e.status} /></td>
                      <td className="py-2 px-2 sm:px-3 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                              <MoreHorizontal className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleView(e)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(e)} className="text-red-600">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Event
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                  {paginatedEvents.length === 0 && !loading && (
                    <tr>
                      <td colSpan="9" className="py-8 text-center text-muted-foreground">
                        {normalizedSearch ? 'No events found matching your search.' : 'No events found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 px-3 sm:px-0">
              {paginatedEvents.map((e) => (
                <Card key={e._id || e.id} className="hover:shadow-lg transition-shadow duration-200">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-lg truncate">{safeStringRender(e.name || e.title)}</h3>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleView(e)}>
                            <Eye className="h-4 w-4 mr-2" />
                            View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(e)} className="text-red-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Event
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {safeStringRender(e.type || 'Unknown')}
                        </span>
                        <StatusBadge status={e.status} />
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p><strong>Date:</strong> {safeStringRender(e.date || e.startDate)}</p>
                        <p><strong>Location:</strong> {safeStringRender(e.location)}</p>
                        <p><strong>Client:</strong> {safeStringRender(e.client)}</p>
                        <p><strong>Budget:</strong> {safeStringRender(e.budget)}</p>
                        <p><strong>Created by:</strong> {safeStringRender(getCreatorDisplayName(e))}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {paginatedEvents.length === 0 && !loading && (
                <div className="col-span-full py-8 text-center text-muted-foreground">
                  {normalizedSearch ? 'No events found matching your search.' : 'No events found.'}
                </div>
              )}
            </div>
          )}
          
          {/* Pagination Controls */}
          {filteredEvents.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 px-3 sm:px-0">
              <div className="text-sm text-muted-foreground">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredEvents.length)} of {filteredEvents.length} events
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
                    <Button
                      key={pageNumber}
                      variant={currentPage === pageNumber ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(pageNumber)}
                      className="h-8 w-8 p-0 text-xs"
                    >
                      {pageNumber}
                    </Button>
                  ))}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Event Half Canvas */}
      <div className={`fixed inset-y-0 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-background shadow-2xl transform transition-transform duration-1000 ease-in-out ${
        viewModalOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        {viewingEvent && (
          <>
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <Eye className="h-4 w-4 text-white" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-foreground">Event Details </h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setViewModalOpen(false);
                    setViewingEvent(null);
                  }}
                  className="h-8 w-8 sm:h-10 sm:w-10  rounded-full transition-all"
                >
                  <X className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </div>
              
              <div className="flex-1 bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-background flex flex-col overflow-hidden">
                <div className="p-3 sm:p-4 flex-1 flex flex-col">
                  {/* Event Header */}
                  <div className="bg-white dark:bg-card rounded-lg shadow-sm border border-gray-100 dark:border-border p-3 mb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-sm font-semibold text-foreground truncate">{safeStringRender(viewingEvent.name || viewingEvent.title)}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <StatusBadge status={viewingEvent.status} />
                          <span className="text-xs text-muted-foreground font-mono bg-muted px-1 py-0.5 rounded">
                            ID: {viewingEvent._id || viewingEvent.id ? (viewingEvent._id || viewingEvent.id).slice(-6) : viewingEvent.id}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Information Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white dark:bg-card rounded-lg shadow-sm border border-gray-100 dark:border-border p-3">
                      <div className="flex items-center gap-1 mb-1">
                        <div className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold text-blue-600">T</span>
                        </div>
                        <label className="text-xs font-semibold text-muted-foreground">Tenant</label>
                      </div>
                      <p className="text-xs font-medium text-foreground truncate">{safeStringRender(viewingEvent.tenantName || viewingEvent.createdBy?.name || 'N/A')}</p>
                    </div>

                    <div className="bg-white dark:bg-card rounded-lg shadow-sm border border-gray-100 dark:border-border p-3">
                      <div className="flex items-center gap-1 mb-1">
                        <div className="w-4 h-4 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold text-primary">O</span>
                        </div>
                        <label className="text-xs font-semibold text-muted-foreground">Organizer</label>
                      </div>
                      <p className="text-xs font-medium text-foreground truncate">{safeStringRender(getCreatorDisplayName(viewingEvent))}</p>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="bg-white dark:bg-card rounded-lg shadow-sm border border-gray-100 dark:border-border p-3 mb-4">
                    <div className="flex items-center gap-1 mb-1">
                      <div className="w-4 h-4 bg-purple-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-purple-600">L</span>
                      </div>
                      <label className="text-xs font-semibold text-muted-foreground">Location</label>
                    </div>
                    <p className="text-xs text-foreground bg-muted p-2 rounded truncate">{safeStringRender(viewingEvent.location || 'N/A')}</p>
                  </div>

                  {/* Date Range */}
                  <div className="bg-white dark:bg-card rounded-lg shadow-sm border border-gray-100 dark:border-border p-3 mb-4">
                    <div className="flex items-center gap-1 mb-2">
                      <div className="w-4 h-4 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-orange-600">D</span>
                      </div>
                      <label className="text-xs font-semibold text-muted-foreground">Event Schedule</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Start</p>
                        <p className="text-xs font-medium text-foreground bg-green-50 dark:bg-green-950/30 p-2 rounded border border-green-200 dark:border-green-800 truncate">
                          {viewingEvent.date || viewingEvent.startDate ?
                            new Date(viewingEvent.date || viewingEvent.startDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric'
                            }) : 'N/A'
                          }
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">End</p>
                        <p className="text-xs font-medium text-foreground bg-red-50 dark:bg-red-950/30 p-2 rounded border border-red-200 dark:border-red-800 truncate">
                          {viewingEvent.endDate ?
                            new Date(viewingEvent.endDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric'
                            }) : 'Not specified'
                          }
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Created Date */}
                  <div className="bg-white dark:bg-card rounded-lg shadow-sm border border-gray-100 dark:border-border p-3 mb-4">
                    <div className="flex items-center gap-1 mb-1">
                      <div className="w-4 h-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-gray-600">C</span>
                      </div>
                      <label className="text-xs font-semibold text-muted-foreground">Created</label>
                    </div>
                    <p className="text-xs text-foreground bg-muted p-2 rounded truncate">
                      {viewingEvent.createdAt ?
                        new Date(viewingEvent.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        }) :
                        (viewingEvent.startDate ? new Date(viewingEvent.startDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        }) : 'N/A')
                      }
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-gray-200 dark:border-border mt-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setViewModalOpen(false);
                        setViewingEvent(null);
                      }}
                      className="w-full sm:w-auto h-8"
                    >
                      Close
                    </Button>
                    <Button
                      size="sm"
                      className="w-full sm:w-auto h-8"
                    >
                      Save Changes
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      
      {/* Backdrop overlay */}
      {viewModalOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"style={{margin:"0px"}}
          onClick={() => {
            setViewModalOpen(false);
            setViewingEvent(null);
          }}
        />
      )}

      {/* Edit Event Modal */}
      {editModalOpen && editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b">
              <h2 className="text-base sm:text-lg font-semibold">Edit Event</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setEditModalOpen(false);
                  setEditingEvent(null);
                }}
                className="h-8 w-8 sm:h-10 sm:w-10"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </div>
            
            <div className="p-4 sm:p-6 space-y-4">
              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Event Name <span className="text-red-500">*</span>
                </label>
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter event name"
                  className={`text-xs sm:text-sm ${formErrors.name ? 'border-red-500' : ''}`}
                />
                {formErrors.name && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Location <span className="text-red-500">*</span>
                </label>
                <Input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Enter location"
                  className={`text-xs sm:text-sm ${formErrors.location ? 'border-red-500' : ''}`}
                />
                {formErrors.location && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.location}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Date <span className="text-red-500">*</span>
                </label>
                <Input
                  name="date"
                  type="date"
                  value={formData.date}
                  onChange={handleChange}
                  className={`text-xs sm:text-sm ${formErrors.date ? 'border-red-500' : ''}`}
                />
                {formErrors.date && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.date}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border border-input bg-background text-xs sm:text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${formErrors.status ? 'border-red-500' : ''}`}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                {formErrors.status && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.status}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditModalOpen(false);
                    setEditingEvent(null);
                  }}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  onClick={handleEventUpdate}
                  className="w-full sm:w-auto"
                >
                  Update Event
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Event Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b">
              <h2 className="text-base sm:text-lg font-semibold">Add New Event</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setAddModalOpen(false);
                  setFormData({
                    title: '',
                    name: '',
                    type: '',
                    date: '',
                    location: '',
                    client: '',
                    budget: '',
                    description: '',
                    guests: '',
                    duration: '',
                    status: 'upcoming'
                  });
                }}
                className="h-8 w-8 sm:h-10 sm:w-10"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </div>
            
            <div className="p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-medium">
                    Event Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter event name"
                    className={`text-xs sm:text-sm ${formErrors.name ? 'border-red-500' : ''}`}
                  />
                  {formErrors.name && (
                    <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-medium">
                    Event Type
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-input bg-background text-xs sm:text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select type</option>
                    <option value="conference">Conference</option>
                    <option value="workshop">Workshop</option>
                    <option value="meeting">Meeting</option>
                    <option value="party">Party</option>
                    <option value="seminar">Seminar</option>
                    <option value="corporate">Corporate</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Location <span className="text-red-500">*</span>
                </label>
                <Input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Enter location"
                  className={`text-xs sm:text-sm ${formErrors.location ? 'border-red-500' : ''}`}
                />
                {formErrors.location && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.location}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-medium">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    name="date"
                    type="date"
                    value={formData.date}
                    onChange={handleChange}
                    className={`text-xs sm:text-sm ${formErrors.date ? 'border-red-500' : ''}`}
                  />
                  {formErrors.date && (
                    <p className="text-red-500 text-xs mt-1">{formErrors.date}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-medium">
                    Duration
                  </label>
                  <Input
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    placeholder="e.g., 2 days, 3 hours"
                    className="text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-medium">
                    Client
                  </label>
                  <Input
                    name="client"
                    value={formData.client}
                    onChange={handleChange}
                    placeholder="Enter client name"
                    className="text-xs sm:text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-medium">
                    Expected Guests
                  </label>
                  <Input
                    name="guests"
                    type="number"
                    value={formData.guests}
                    onChange={handleChange}
                    placeholder="Enter number of guests"
                    className="text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Budget (₹)
                </label>
                <Input
                  name="budget"
                  type="number"
                  value={formData.budget}
                  onChange={handleChange}
                  placeholder="Enter budget amount"
                  className="text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Enter event description"
                  rows={3}
                  className="w-full px-3 py-2 border border-input bg-background text-xs sm:text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-medium">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border border-input bg-background text-xs sm:text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring ${formErrors.status ? 'border-red-500' : ''}`}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                {formErrors.status && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.status}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAddModalOpen(false);
                    setFormData({
                      title: '',
                      name: '',
                      type: '',
                      date: '',
                      location: '',
                      client: '',
                      budget: '',
                      description: '',
                      guests: '',
                      duration: '',
                      status: 'upcoming'
                    });
                  }}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  onClick={handleEventCreate}
                  className="w-full sm:w-auto"
                >
                  Create Event
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
