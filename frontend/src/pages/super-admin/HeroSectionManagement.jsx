import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Link } from 'react-router-dom'
import { heroSectionAPI } from '@/lib/api'
import { Pencil, Trash2, Plus, Eye, EyeOff, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function HeroSectionManagement() {
  const { toast } = useToast()
  const [heroSections, setHeroSections] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState("create") // "create", "edit", "view"
  const [viewingHero, setViewingHero] = useState(null)
  const [formData, setFormData] = useState({
    heading: '',
    subtitle: '',
    description: '',
    isActive: true
  })

  useEffect(() => {
    fetchHeroSections()
  }, [])

  const fetchHeroSections = async () => {
    try {
      const data = await heroSectionAPI.getAll()
      setHeroSections(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error fetching hero sections:', error)
      toast({
        title: "Error",
        description: "Failed to load hero sections",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingId) {
        await heroSectionAPI.update(editingId, formData)
        toast({
          title: "Success",
          description: "Hero section updated successfully"
        })
      } else {
        await heroSectionAPI.create(formData)
        toast({
          title: "Success",
          description: "Hero section created successfully"
        })
      }
      setShowForm(false)
      setEditingId(null)
      resetForm()
      fetchHeroSections()
    } catch (error) {
      console.error('Error saving hero section:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to save hero section",
        variant: "destructive"
      })
    }
  }

  const handleView = (heroSection) => {
    setViewingHero(heroSection)
    setSheetMode("view")
    setSheetOpen(true)
  }

  const handleEdit = (heroSection) => {
    setFormData({
      heading: heroSection.heading || '',
      subtitle: heroSection.subtitle || '',
      description: heroSection.description || '',
      isActive: heroSection.isActive !== undefined ? heroSection.isActive : true
    })
    setEditingId(heroSection._id)
    setSheetMode("edit")
    setSheetOpen(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this hero section?')) return
    try {
      await heroSectionAPI.delete(id)
      toast({
        title: "Success",
        description: "Hero section deleted successfully"
      })
      fetchHeroSections()
    } catch (error) {
      console.error('Error deleting hero section:', error)
      toast({
        title: "Error",
        description: "Failed to delete hero section",
        variant: "destructive"
      })
    }
  }

  const resetForm = () => {
    setFormData({
      heading: '',
      subtitle: '',
      description: '',
      isActive: true
    })
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    resetForm()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen  p-6">
      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Hero Section Management</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">Hero Section Management</h1>
          </div>
          <Button onClick={() => { resetForm(); setEditingId(null); setSheetMode("create"); setSheetOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Create New
          </Button>
        </div>
      </div>

      {/* ── HALF CANVAS ── */}
      <div className={`fixed top-1/2 right-0 z-[60] w-full sm:w-1/2 lg:w-2/5 bg-white shadow-2xl transform -translate-y-1/2 transition-transform duration-700 ease-in-out ${
        sheetOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        <div className="flex flex-col h-[95vh] max-h-[95vh]">
          {/* Header */}
          <div className={`flex items-center justify-between p-3 sm:p-4 border-b shadow-sm flex-shrink-0 ${
            sheetMode === "create" ? "bg-gradient-to-r from-teal-50 to-green-50" :
            sheetMode === "edit" ? "bg-gradient-to-r from-amber-50 to-orange-50" :
            "bg-gradient-to-r from-blue-50 to-indigo-50"
          }`}>
            <div className="flex items-center gap-3">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                sheetMode === "create" ? "bg-teal-600" :
                sheetMode === "edit" ? "bg-amber-500" :
                "bg-blue-600"
              }`}>
                {sheetMode === "create" && <Plus className="h-4 w-4 text-white" />}
                {sheetMode === "edit" && <Pencil className="h-4 w-4 text-white" />}
                {sheetMode === "view" && <Eye className="h-4 w-4 text-white" />}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800">
                {sheetMode === "create" && "Create Hero Section"}
                {sheetMode === "edit" && "Edit Hero Section"}
                {sheetMode === "view" && "Hero Section Details"}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSheetOpen(false)}
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-full transition-all"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          
          {/* Content */}
          <div className="flex-1 bg-gradient-to-b from-gray-50 to-white flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
              {sheetMode === "create" && (
                <div className="py-2">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="heading">Heading</Label>
                      <Input
                        id="heading"
                        value={formData.heading}
                        onChange={(e) => setFormData({ ...formData, heading: e.target.value })}
                        placeholder="Enter main heading"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="subtitle">Subtitle</Label>
                      <Input
                        id="subtitle"
                        value={formData.subtitle}
                        onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                        placeholder="Enter subtitle"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Enter description"
                        rows={4}
                        required
                      />
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="isActive"
                        checked={formData.isActive}
                        onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                      />
                      <Label htmlFor="isActive">Active</Label>
                    </div>
                  </form>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="py-2">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="heading">Heading</Label>
                      <Input
                        id="heading"
                        value={formData.heading}
                        onChange={(e) => setFormData({ ...formData, heading: e.target.value })}
                        placeholder="Enter main heading"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="subtitle">Subtitle</Label>
                      <Input
                        id="subtitle"
                        value={formData.subtitle}
                        onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                        placeholder="Enter subtitle"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Enter description"
                        rows={4}
                        required
                      />
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="isActive"
                        checked={formData.isActive}
                        onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                      />
                      <Label htmlFor="isActive">Active</Label>
                    </div>
                  </form>
                </div>
              )}
              
              {sheetMode === "view" && viewingHero && (
                <div className="py-2">
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium">Heading</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm mt-1">{viewingHero.heading}</div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Subtitle</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm mt-1">{viewingHero.subtitle}</div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Description</Label>
                      <div className="px-3 py-2 bg-muted/50 rounded text-sm mt-1 whitespace-pre-wrap">{viewingHero.description}</div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Status</Label>
                      <div className="mt-1">
                        <Badge variant={viewingHero.isActive ? "default" : "secondary"}>
                          {viewingHero.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="p-3 sm:p-4 border-t bg-white shadow-sm">
              {sheetMode === "create" && (
                <div className="flex gap-2">
                  <Button onClick={handleSubmit} className="flex-1">Create</Button>
                  <Button variant="outline" onClick={() => setSheetOpen(false)} className="flex-1">Cancel</Button>
                </div>
              )}
              
              {sheetMode === "edit" && (
                <div className="flex gap-2">
                  <Button onClick={handleSubmit} className="flex-1">Update</Button>
                  <Button variant="outline" onClick={() => setSheetOpen(false)} className="flex-1">Cancel</Button>
                </div>
              )}
              
              {sheetMode === "view" && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setSheetOpen(false)} className="flex-1">Close</Button>
                  <Button onClick={() => { setSheetMode("edit"); }} className="flex-1">Edit</Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop Overlay */}
      {sheetOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"style={{margin:"0px"}}
          onClick={() => setSheetOpen(false)}
        />
      )}

      {/* Hero Sections List */}
      <div className="space-y-4">
        {heroSections.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-500">No hero sections found. Create one to get started.</p>
            </CardContent>
          </Card>
        ) : (
          heroSections.map((heroSection) => (
            <Card key={heroSection._id}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{heroSection.heading}</h3>
                      <Badge variant={heroSection.isActive ? "default" : "secondary"}>
                        {heroSection.isActive ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                        {heroSection.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-gray-600 mb-4">{heroSection.description}</p>
                    <div className="text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Span Text:</span>
                        <span className="text-gray-600 ml-2">{heroSection.subtitle}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button size="sm" variant="outline" onClick={() => handleView(heroSection)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleEdit(heroSection)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(heroSection._id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
