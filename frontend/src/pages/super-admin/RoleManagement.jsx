import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Users, 
  Shield, 
  Building2, 
  Settings, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter,
  Eye,
  UserPlus,
  Lock,
  Unlock,
  Key
} from 'lucide-react'
import { useRole } from '@/contexts/RoleContext'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Link } from 'react-router-dom'

const mockRoles = [
  {
    id: 1,
    name: 'Super Admin',
    description: 'Full system access with all permissions',
    permissions: [
      'create_admins',
      'manage_admins',
      'view_all_tickets',
      'manage_subscriptions',
      'system_settings',
      'audit_logs',
      'manage_events',
      'manage_revenue',
      'platform_analytics'
    ],
    userCount: 1,
    color: 'bg-purple-100 text-purple-800',
    icon: Shield,
    isSystem: true
  },
  {
    id: 2,
    name: 'Company Admin',
    description: 'Company-level administration with tenant management',
    permissions: [
      'manage_staff',
      'manage_events',
      'view_analytics',
      'company_settings',
      'manage_attendees',
      'create_tickets',
      'manage_tickets'
    ],
    userCount: 12,
    color: 'bg-blue-100 text-blue-800',
    icon: Building2,
    isSystem: false
  },
  {
    id: 3,
    name: 'Manager',
    description: 'Event management and team coordination',
    permissions: [
      'manage_events',
      'view_analytics',
      'manage_staff',
      'manage_attendees',
      'create_tickets',
      'manage_tickets'
    ],
    userCount: 8,
    color: 'bg-green-100 text-green-800',
    icon: Settings,
    isSystem: false
  },
  {
    id: 4,
    name: 'Staff',
    description: 'Basic event and attendee management',
    permissions: [
      'view_events',
      'manage_attendees',
      'create_tickets',
      'view_tickets'
    ],
    userCount: 25,
    color: 'bg-gray-100 text-gray-800',
    icon: Users,
    isSystem: false
  }
]

const mockUsers = [
  {
    id: 1,
    name: 'John Smith',
    email: 'john.smith@company.com',
    role: 'Company Admin',
    roleId: 2,
    status: 'active',
    createdAt: '2024-03-15T10:30:00Z',
    lastLogin: '2024-03-16T14:20:00Z',
    avatar: '/avatars/john.jpg'
  },
  {
    id: 2,
    name: 'Sarah Johnson',
    email: 'sarah.johnson@company.com',
    role: 'Manager',
    roleId: 3,
    status: 'active',
    createdAt: '2024-03-10T09:15:00Z',
    lastLogin: '2024-03-15T16:45:00Z',
    avatar: '/avatars/sarah.jpg'
  },
  {
    id: 3,
    name: 'Mike Wilson',
    email: 'mike.wilson@company.com',
    role: 'Staff',
    roleId: 4,
    status: 'active',
    createdAt: '2024-03-05T11:00:00Z',
    lastLogin: '2024-03-14T10:30:00Z',
    avatar: '/avatars/mike.jpg'
  }
]

export default function RoleManagement() {
  const { role } = useRole()
  const [roles, setRoles] = useState(mockRoles)
  const [users, setUsers] = useState(mockUsers)
  const [selectedRole, setSelectedRole] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [showCreateRole, setShowCreateRole] = useState(false)
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [editingRoleId, setEditingRoleId] = useState(null)
  const [activeTab, setActiveTab] = useState('roles')

  const [newRoleData, setNewRoleData] = useState({
    name: '',
    description: '',
    permissions: []
  })

  const [showPermissionModal, setShowPermissionModal] = useState(false)
  const [selectedPermissions, setSelectedPermissions] = useState([])
  const [customPermission, setCustomPermission] = useState('')

  const availablePermissions = [
    'create_admins',
    'manage_admins', 
    'view_all_tickets',
    'manage_subscriptions',
    'system_settings',
    'audit_logs',
    'manage_events',
    'manage_revenue',
    'platform_analytics',
    'manage_staff',
    'view_analytics',
    'company_settings',
    'manage_attendees',
    'create_tickets',
    'manage_tickets',
    'view_events',
    'view_tickets'
  ]

  const getPermissionLabel = (permission) => {
    const labels = {
      'create_admins': 'Create Admins',
      'manage_admins': 'Manage Admins',
      'view_all_tickets': 'View All Tickets',
      'manage_subscriptions': 'Manage Subscriptions',
      'system_settings': 'System Settings',
      'audit_logs': 'Audit Logs',
      'manage_events': 'Manage Events',
      'manage_revenue': 'Manage Revenue',
      'platform_analytics': 'Platform Analytics',
      'manage_staff': 'Manage Staff',
      'view_analytics': 'View Analytics',
      'company_settings': 'Company Settings',
      'manage_attendees': 'Manage Attendees',
      'create_tickets': 'Create Tickets',
      'manage_tickets': 'Manage Tickets',
      'view_events': 'View Events',
      'view_tickets': 'View Tickets'
    }
    return labels[permission] || permission
  }

  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    roleId: '',
    password: ''
  })

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter
    const matchesRole = roleFilter === 'all' || user.role === roleFilter
    return matchesSearch && matchesStatus && matchesRole
  })

  const getRoleStats = () => {
    return {
      total: roles.length,
      system: roles.filter(r => r.isSystem).length,
      custom: roles.filter(r => !r.isSystem).length
    }
  }

  const getUserStats = () => {
    return {
      total: users.length,
      active: users.filter(u => u.status === 'active').length,
      inactive: users.filter(u => u.status === 'inactive').length
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'
      case 'inactive': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  const createRole = (e) => {
    e.preventDefault()
    
    if (editingRoleId) {
      // Update existing role
      setRoles(prev => prev.map(role => 
        role.id === editingRoleId 
          ? { ...role, name: newRoleData.name, description: newRoleData.description, permissions: selectedPermissions }
          : role
      ))
    } else {
      // Create new role
      const newRole = {
        id: roles.length + 1,
        name: newRoleData.name,
        description: newRoleData.description,
        permissions: selectedPermissions,
        userCount: 0,
        color: 'bg-indigo-100 text-indigo-800',
        icon: Settings,
        isSystem: false
      }

      setRoles(prev => [...prev, newRole])
    }

    setNewRoleData({ name: '', description: '', permissions: [] })
    setSelectedPermissions([])
    setEditingRoleId(null)
    setShowCreateRole(false)
  }

  const addPermission = (permission) => {
    if (!selectedPermissions.includes(permission)) {
      setSelectedPermissions(prev => [...prev, permission])
    }
  }

  const removePermission = (permission) => {
    setSelectedPermissions(prev => prev.filter(p => p !== permission))
  }

  const addCustomPermission = () => {
    if (customPermission.trim() && !availablePermissions.includes(customPermission.trim())) {
      const newPermissions = [...selectedPermissions, customPermission.trim()]
      setSelectedPermissions(newPermissions)
      setCustomPermission('')
    }
  }

  const createUser = (e) => {
    e.preventDefault()
    
    const newUser = {
      id: users.length + 1,
      name: newUserData.name,
      email: newUserData.email,
      role: roles.find(r => r.id === parseInt(newUserData.roleId))?.name || 'Staff',
      roleId: parseInt(newUserData.roleId),
      status: 'active',
      createdAt: new Date().toISOString(),
      lastLogin: null,
      avatar: `/avatars/${newUserData.name.toLowerCase().replace(' ', '')}.jpg`
    }

    setUsers(prev => [...prev, newUser])
    setNewUserData({ name: '', email: '', roleId: '', password: '' })
    setShowCreateUser(false)
  }

  const deleteRole = (roleId) => {
    if (window.confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      setRoles(prev => prev.filter(role => role.id !== roleId))
      if (selectedRole?.id === roleId) {
        setSelectedRole(null)
      }
    }
  }

  const editRole = (roleId) => {
    const roleToEdit = roles.find(r => r.id === roleId)
    if (roleToEdit) {
      setNewRoleData({
        name: roleToEdit.name,
        description: roleToEdit.description,
        permissions: roleToEdit.permissions
      })
      setSelectedPermissions(roleToEdit.permissions)
      setEditingRoleId(roleId)
      setShowCreateRole(true)
    }
  }

  const deleteUser = (userId) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      setUsers(prev => prev.filter(user => user.id !== userId))
      if (selectedUser?.id === userId) {
        setSelectedUser(null)
      }
    }
  }

  const updateUserStatus = (userId, newStatus) => {
    setUsers(prev => prev.map(user => 
      user.id === userId ? { ...user, status: newStatus } : user
    ))
  }

  const roleStats = getRoleStats()
  const userStats = getUserStats()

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
                  <BreadcrumbPage>Role Management</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Role Management</h1>
          </div>
            <div className="flex items-center gap-2">
             
              <Button
                onClick={() => setShowCreateRole(true)}
                className="bg-primary hover:bg-primary/90"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Role
              </Button>
            </div>
          </div>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Roles</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{roleStats.total}</p>
              </div>
              <Shield className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">System Roles</p>
                <p className="text-2xl font-bold text-purple-600">{roleStats.system}</p>
              </div>
              <Lock className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Custom Roles</p>
                <p className="text-2xl font-bold text-blue-600">{roleStats.custom}</p>
              </div>
              <Unlock className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Users</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-foreground">{userStats.total}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
       

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>System & Custom Roles</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {roles.map(role => (
                  <div
                    key={role.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md ${
                      selectedRole?.id === role.id
                        ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30'
                        : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
                    }`}
                    onClick={() => setSelectedRole(role)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg ${role.color}`}>
                          <role.icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-foreground">{role.name}</h3>
                          {role.isSystem && (
                            <Badge className="ml-2 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800">System</Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {!role.isSystem && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                editRole(role.id)
                              }}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                deleteRole(role.id)
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{role.description}</p>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Users with this role</p>
                        <p className="text-lg font-bold text-gray-900 dark:text-foreground">{role.userCount}</p>
                      </div>
                      <Key className="h-4 w-4 text-gray-400" />
                    </div>
                    <div className="mt-3">
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Permissions:</p>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.slice(0, 3).map((permission, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {permission.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                        {role.permissions.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{role.permissions.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Search and Filter */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search by name or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-full"
                    />
                  </div>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="Super Admin">Super Admin</SelectItem>
                    <SelectItem value="Company Admin">Company Admin</SelectItem>
                    <SelectItem value="Manager">Manager</SelectItem>
                    <SelectItem value="Staff">Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Users List */}
              <div className="space-y-3">
                {filteredUsers.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No users found matching your criteria.
                  </div>
                ) : (
                  filteredUsers.map(user => (
                    <div
                      key={user.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md ${
                        selectedUser?.id === user.id
                          ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30'
                          : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
                      }`}
                      onClick={() => setSelectedUser(user)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-foreground">{user.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{user.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(user.status)}>
                            {user.status}
                          </Badge>
                          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
                            {user.role}
                          </Badge>
                          <div className="flex gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                // Edit user functionality
                              }}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                deleteUser(user.id)
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <div>
                          <p>Created: {new Date(user.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p>Last Login: {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Selected Role Details */}
      {selectedRole && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Role Details: {selectedRole.name}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedRole(null)}
              >
                ×
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-lg ${selectedRole.color}`}>
                <selectedRole.icon className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 dark:text-foreground">{selectedRole.name}</h3>
                <p className="text-gray-600 dark:text-gray-400">{selectedRole.description}</p>
                <div className="mt-2">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Users with this role: {selectedRole.userCount}</p>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-foreground mb-3">All Permissions:</h4>
              <div className="grid grid-cols-2 gap-2">
                {selectedRole.permissions.map((permission, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                    <Key className="h-4 w-4 text-primary" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{permission.replace(/_/g, ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected User Details */}
      {selectedUser && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              User Details: {selectedUser.name}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedUser(null)}
              >
                ×
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <img
                src={selectedUser.avatar}
                alt={selectedUser.name}
                className="w-16 h-16 rounded-full object-cover"
              />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 dark:text-foreground">{selectedUser.name}</h3>
                <p className="text-gray-600 dark:text-gray-400">{selectedUser.email}</p>
                <div className="mt-2 flex gap-2">
                  <Badge className={getStatusColor(selectedUser.status)}>
                    {selectedUser.status}
                  </Badge>
                  <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800">
                    {selectedUser.role}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
              <div>
                <p>Created: {new Date(selectedUser.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <p>Last Login: {selectedUser.lastLogin ? new Date(selectedUser.lastLogin).toLocaleDateString() : 'Never'}</p>
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => updateUserStatus(selectedUser.id, selectedUser.status === 'active' ? 'inactive' : 'active')}
              >
                {selectedUser.status === 'active' ? 'Deactivate' : 'Activate'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  // Reset password functionality
                }}
              >
                Reset Password
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Role Modal */}
      {showCreateRole && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] px-4" style={{margin:"0px"}}>
          <div className="bg-background rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-foreground">
                {editingRoleId ? 'Edit Role' : 'Create New Role'}
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowCreateRole(false)
                  setEditingRoleId(null)
                  setNewRoleData({ name: '', description: '', permissions: [] })
                  setSelectedPermissions([])
                }}
              >
                ×
              </Button>
            </div>
            <form onSubmit={createRole} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Role Name
                  </label>
                  <Input
                    value={newRoleData.name}
                    onChange={(e) => setNewRoleData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter role name"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={newRoleData.description}
                    onChange={(e) => setNewRoleData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe the role and its responsibilities"
                    rows={1}
                    className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Permissions ({selectedPermissions.length} selected)
                </label>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {availablePermissions.map(permission => (
                      <div
                        key={permission}
                        className={`p-2 border rounded cursor-pointer transition-colors ${
                          selectedPermissions.includes(permission)
                            ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-950/30 dark:text-blue-300'
                            : 'border-gray-200 hover:border-gray-300 text-gray-700 dark:border-gray-600 dark:hover:border-gray-500 dark:text-gray-300'
                        }`}
                        onClick={() => addPermission(permission)}
                      >
                        {getPermissionLabel(permission)}
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex gap-2 mt-3">
                    <div className="flex-1">
                      <Input
                        value={customPermission}
                        onChange={(e) => setCustomPermission(e.target.value)}
                        placeholder="Add custom permission..."
                        className="w-full"
                      />
                    </div>
                    <Button
                      type="button"
                      onClick={addCustomPermission}
                      disabled={!customPermission.trim()}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Add Custom
                    </Button>
                  </div>
                  
                  {selectedPermissions.length > 0 && (
                    <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Selected Permissions:</p>
                      <div className="flex flex-wrap gap-1">
                        {selectedPermissions.map((permission, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs"
                          >
                            {getPermissionLabel(permission)}
                            <button
                              type="button"
                              onClick={() => removePermission(permission)}
                              className="ml-1 text-red-500 hover:text-red-700"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowCreateRole(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-primary hover:bg-primary/90"
                  disabled={selectedPermissions.length === 0}
                >
                  {editingRoleId ? 'Update Role' : 'Create Role'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
 
     
    </div>
  )
}
