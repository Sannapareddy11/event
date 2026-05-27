import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Search, Plus, Upload, FileText, Image, File, Download, Trash2,
  Eye, MoreHorizontal, RefreshCw, FolderOpen, X, ChevronLeft, ChevronRight
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { filesAPI, eventsAPI } from "@/lib/api";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

const MIME_META = {
  "application/pdf":  { icon: FileText, label: "PDF",   color: "text-red-500 dark:text-red-400",   bg: "bg-red-50 dark:bg-red-950/30"   },
  "image/jpeg":       { icon: Image,    label: "Image",  color: "text-blue-500 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-950/30"  },
  "image/png":        { icon: Image,    label: "Image",  color: "text-blue-500 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-950/30"  },
  "image/gif":        { icon: Image,    label: "Image",  color: "text-blue-500 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-950/30"  },
  "image/webp":       { icon: Image,    label: "Image",  color: "text-blue-500 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-950/30"  },
  "text/csv":         { icon: File,     label: "CSV",    color: "text-green-500 dark:text-green-400", bg: "bg-green-50 dark:bg-green-950/30" },
  "text/plain":       { icon: FileText, label: "Text",   color: "text-gray-500 dark:text-gray-400",  bg: "bg-gray-50 dark:bg-gray-800/50"  },
  "application/vnd.ms-excel": { icon: File, label: "Excel", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-950/30" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { icon: File, label: "Excel", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-950/30" },
  "application/msword": { icon: FileText, label: "Word", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/30" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { icon: FileText, label: "Word", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/30" },
};

const getMeta = (mime) => MIME_META[mime] || { icon: File, label: "File", color: "text-gray-500 dark:text-gray-400", bg: "bg-gray-50 dark:bg-gray-800/50" };
const formatSize = (b) => { if (!b) return "0 B"; const k=1024,s=["B","KB","MB","GB"],i=Math.floor(Math.log(b)/Math.log(k)); return `${(b/Math.pow(k,i)).toFixed(1)} ${s[i]}`; };
const formatDate = (d) => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "-";

const CATEGORIES = ["Documents","Images","Spreadsheets","Other"];

export default function FileManager() {
  const [files,       setFiles]       = useState([]);
  const [events,      setEvents]      = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [search,      setSearch]      = useState("");
  const [catFilter,   setCatFilter]   = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS = 16;
  const [uploadOpen,  setUploadOpen]  = useState(false);
  const [viewOpen,    setViewOpen]    = useState(false);
  const [editOpen,    setEditOpen]    = useState(false);
  const [deleteOpen,  setDeleteOpen]  = useState(false);
  const [selected,    setSelected]    = useState(null);
  const [uploading,   setUploading]   = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [dragActive,  setDragActive]  = useState(false);
  const [uploadFile,  setUploadFile]  = useState(null);
  const [uploadMeta,  setUploadMeta]  = useState({ description:"", category:"", event:"" });
  const [editForm,    setEditForm]    = useState({ description:"", category:"", event:"" });
  const fileRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const [fr, er] = await Promise.allSettled([filesAPI.getAll(), eventsAPI.getAll()]);
      setFiles(fr.status==="fulfilled" ? (Array.isArray(fr.value)?fr.value:[]) : []);
      setEvents(er.status==="fulfilled" ? (Array.isArray(er.value)?er.value:[]) : []);
    } catch (e) { toast({ title:"Error", description:e.message, variant:"destructive" }); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = files.filter(f => {
    const ms = !search || f.originalName?.toLowerCase().includes(search.toLowerCase()) || f.description?.toLowerCase().includes(search.toLowerCase());
    const mc = catFilter==="all" || f.category===catFilter;
    return ms && mc;
  });
  const totalPages = Math.max(1,Math.ceil(filtered.length/ITEMS));
  const paginated  = filtered.slice((currentPage-1)*ITEMS, currentPage*ITEMS);

  const validateFile = (file) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      'application/pdf',
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'text/csv', 'text/plain',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (file.size > maxSize) {
      toast({
        title:"File Too Large", 
        description:`File size (${formatSize(file.size)}) exceeds the 10MB limit.`, 
        variant:"destructive"
      });
      return false;
    }
    
    if (!allowedTypes.includes(file.type)) {
      toast({
        title:"Unsupported File Type", 
        description:`File type "${file.type}" is not supported. Please upload PDF, Images, Excel, Word, CSV, or Text files.`, 
        variant:"destructive"
      });
      return false;
    }
    
    return true;
  };

  const handleDrop = (e) => { 
    e.preventDefault(); 
    setDragActive(false); 
    const f = e.dataTransfer.files[0]; 
    if (f && validateFile(f)) {
      setUploadFile(f);
    }
  };

  const handleFileSelect = (e) => {
    const f = e.target.files[0];
    if (f && validateFile(f)) {
      setUploadFile(f);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) { 
      toast({title:"No File Selected",description:"Please select a file to upload.",variant:"destructive"}); 
      return; 
    }
    
    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (uploadFile.size > maxSize) {
      toast({
        title:"File Too Large", 
        description:`File size (${formatSize(uploadFile.size)}) exceeds the 10MB limit. Please compress or choose a smaller file.`, 
        variant:"destructive"
      });
      return;
    }
    
    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'text/csv', 'text/plain',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (!allowedTypes.includes(uploadFile.type)) {
      toast({
        title:"Unsupported File Type", 
        description:`File type "${uploadFile.type}" is not supported. Please upload PDF, Images, Excel, Word, CSV, or Text files.`, 
        variant:"destructive"
      });
      return;
    }
    
    setUploading(true);
    try {
      await filesAPI.upload(uploadFile, uploadMeta);
      toast({
        title:"✅ File Uploaded Successfully", 
        description:`"${uploadFile.name}" has been uploaded and is ready to use.`
      });
      setUploadOpen(false); 
      setUploadFile(null); 
      setUploadMeta({description:"",category:"",event:""});
      await load();
    } catch (e) {
      console.error('Upload error:', e);
      
      // Provide specific error messages based on error type
      let errorMessage = "An unexpected error occurred while uploading the file.";
      let errorTitle = "Upload Failed";
      
      if (e.message) {
        if (e.message.includes('network') || e.message.includes('fetch')) {
          errorTitle = "Network Error";
          errorMessage = "Unable to connect to the server. Please check your internet connection and try again.";
        } else if (e.message.includes('413') || e.message.includes('too large')) {
          errorTitle = "File Too Large";
          errorMessage = "The file is too large for the server to process. Please try a smaller file or contact your administrator.";
        } else if (e.message.includes('415') || e.message.includes('unsupported')) {
          errorTitle = "Unsupported File Type";
          errorMessage = "This file type is not supported by the server. Please use PDF, Images, Excel, Word, CSV, or Text files.";
        } else if (e.message.includes('401') || e.message.includes('unauthorized')) {
          errorTitle = "Permission Denied";
          errorMessage = "You don't have permission to upload files. Please contact your administrator.";
        } else if (e.message.includes('409') || e.message.includes('conflict')) {
          errorTitle = "File Already Exists";
          errorMessage = "A file with this name already exists. Please rename your file and try again.";
        } else if (e.message.includes('500') || e.message.includes('server error')) {
          errorTitle = "Server Error";
          errorMessage = "The server encountered an error while processing your upload. Please try again later or contact support.";
        } else {
          errorMessage = e.message;
        }
      }
      
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive"
      });
    } finally { 
      setUploading(false); 
    }
  };

  const openEdit = (f) => { setSelected(f); setEditForm({description:f.description||"",category:f.category||"",event:f.event?._id||""}); setEditOpen(true); };

  const handleEdit = async () => {
    setSaving(true);
    try { await filesAPI.update(selected._id, editForm); toast({title:"✅ File updated"}); setEditOpen(false); await load(); }
    catch (e) { toast({title:"Error",description:e.message,variant:"destructive"}); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try { await filesAPI.delete(selected._id); toast({title:"✅ File deleted"}); setDeleteOpen(false); await load(); }
    catch (e) { toast({title:"Error",description:e.message,variant:"destructive"}); }
    finally { setSaving(false); }
  };

  const handleDownload = (f) => {
    const a = document.createElement("a"); a.href=`${BASE}${f.url}`; a.download=f.originalName||f.name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const catCounts = { all:files.length };
  CATEGORIES.forEach(c => { catCounts[c]=files.filter(f=>f.category===c).length; });

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="rounded-xl border bg-card/50 px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>File Manager</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <h1 className="mt-1 text-2xl font-bold">File Manager</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{files.length} file{files.length!==1?"s":""} stored</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className={`h-4 w-4 mr-1.5 ${loading?"animate-spin":""}`}/>Refresh</Button>
            <Button size="sm" onClick={()=>setUploadOpen(true)}><Upload className="h-4 w-4 mr-1.5"/>Upload File</Button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {CATEGORIES.map(cat => {
          const icons={Documents:FileText,Images:Image,Spreadsheets:File,Other:FolderOpen};
          const Icon=icons[cat]||File;
          const clr={Documents:"text-red-500 bg-red-50 dark:text-red-400 dark:bg-red-950/30",Images:"text-blue-500 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/30",Spreadsheets:"text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-950/30",Other:"text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800/50"};
          const [tc,bc]=(clr[cat]||"text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800/50").split(" ");
          return (
            <Card key={cat} className={`cursor-pointer transition-all ${catFilter===cat?"ring-2 ring-primary":""}`} onClick={()=>{setCatFilter(catFilter===cat?"all":cat);setCurrentPage(1);}}>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${bc}`}><Icon className={`h-4 w-4 ${tc}`}/></div>
                  <div><p className="text-xs text-muted-foreground">{cat}</p><p className="text-xl font-bold">{catCounts[cat]||0}</p></div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Search & filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
          <Input placeholder="Search files…" value={search} onChange={e=>{setSearch(e.target.value);setCurrentPage(1);}} className="pl-9"/>
        </div>
        <Select value={catFilter} onValueChange={v=>{setCatFilter(v);setCurrentPage(1);}}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Types"/></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All ({files.length})</SelectItem>
            {CATEGORIES.map(c=><SelectItem key={c} value={c}>{c} ({catCounts[c]||0})</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* File Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1,2,3,4].map(i=><div key={i} className="rounded-xl border bg-card animate-pulse"><div className="h-32 bg-muted rounded-t-xl"/><div className="p-3 space-y-2"><div className="h-4 bg-muted rounded w-3/4"/><div className="h-3 bg-muted rounded w-1/2"/></div></div>)}
        </div>
      ) : paginated.length === 0 ? (
        <Card><CardContent className="py-16 text-center">
          <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-3"/>
          <p className="text-lg font-medium">{search||catFilter!=="all"?"No files match your filter":"No files yet"}</p>
          <p className="text-sm text-muted-foreground mt-1">{search||catFilter!=="all"?"Try adjusting your search":"Upload your first file to get started"}</p>
          {!search&&catFilter==="all"&&<Button className="mt-4" onClick={()=>setUploadOpen(true)}><Upload className="h-4 w-4 mr-2"/>Upload File</Button>}
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginated.map(f => {
            const meta=getMeta(f.mimetype); const Icon=meta.icon;
            return (
              <Card key={f._id} className="group hover:shadow-md transition-shadow overflow-hidden">
                <div className={`h-28 flex items-center justify-center ${meta.bg} relative`}>
                  {f.mimetype?.startsWith("image/")
                    ? <img src={`${BASE}${f.url}`} alt={f.originalName} className="h-full w-full object-cover"/>
                    : <Icon className={`h-12 w-12 ${meta.color}`}/>}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button size="icon" variant="secondary" className="h-8 w-8" onClick={()=>{setSelected(f);setViewOpen(true);}}><Eye className="h-4 w-4"/></Button>
                    <Button size="icon" variant="secondary" className="h-8 w-8" onClick={()=>handleDownload(f)}><Download className="h-4 w-4"/></Button>
                  </div>
                </div>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate" title={f.originalName}>{f.originalName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatSize(f.size)} · {formatDate(f.createdAt)}</p>
                      {f.event?.title&&<p className="text-xs text-primary mt-0.5 truncate">📅 {f.event.title}</p>}
                      {f.description&&<p className="text-xs text-muted-foreground mt-1 truncate">{f.description}</p>}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0"><MoreHorizontal className="h-4 w-4"/></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={()=>{setSelected(f);setViewOpen(true);}}><Eye className="h-4 w-4 mr-2"/>View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={()=>handleDownload(f)}><Download className="h-4 w-4 mr-2"/>Download</DropdownMenuItem>
                        <DropdownMenuItem onClick={()=>openEdit(f)}><FileText className="h-4 w-4 mr-2"/>Edit Info</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600" onClick={()=>{setSelected(f);setDeleteOpen(true);}}><Trash2 className="h-4 w-4 mr-2"/>Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    <Badge variant="outline" className="text-xs px-1.5 py-0">{meta.label}</Badge>
                    {f.category&&<Badge variant="secondary" className="text-xs px-1.5 py-0">{f.category}</Badge>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages>1&&(
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} disabled={currentPage===1}><ChevronLeft className="h-4 w-4"/></Button>
          {Array.from({length:totalPages},(_,i)=>i+1).map(n=><Button key={n} size="sm" variant={currentPage===n?"default":"outline"} className="h-8 w-8 p-0" onClick={()=>setCurrentPage(n)}>{n}</Button>)}
          <Button variant="outline" size="sm" onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} disabled={currentPage===totalPages}><ChevronRight className="h-4 w-4"/></Button>
        </div>
      )}

      {/* Upload Modal */}
      <Dialog open={uploadOpen} onOpenChange={o=>{if(!o){setUploadOpen(false);setUploadFile(null);setUploadMeta({description:"",category:"",event:""}); }}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><span className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center"><Upload className="h-4 w-4 text-primary-foreground"/></span>Upload File</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${dragActive?"border-primary bg-primary/5":"border-muted-foreground/30 hover:border-primary/50"}`}
              onDragEnter={()=>setDragActive(true)} onDragLeave={()=>setDragActive(false)} onDragOver={e=>e.preventDefault()} onDrop={handleDrop} onClick={()=>fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" className="hidden" onChange={handleFileSelect} accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.xlsx,.xls,.csv,.doc,.docx,.txt"/>
              {uploadFile ? (
                <div className="flex items-center justify-center gap-2">
                  <File className="h-6 w-6 text-primary"/>
                  <div className="text-left"><p className="text-sm font-medium">{uploadFile.name}</p><p className="text-xs text-muted-foreground">{formatSize(uploadFile.size)}</p></div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 ml-1" onClick={e=>{e.stopPropagation();setUploadFile(null);}}><X className="h-3 w-3"/></Button>
                </div>
              ) : (
                <><Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2"/><p className="text-sm font-medium">Drop file here or click to browse</p><p className="text-xs text-muted-foreground mt-1">PDF, Images, Excel, Word, CSV · Max 10MB</p></>
              )}
            </div>
            <div><Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Description</Label><Input placeholder="Optional…" value={uploadMeta.description} onChange={e=>setUploadMeta(p=>({...p,description:e.target.value}))}/></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Category</Label>
                <Select value={uploadMeta.category} onValueChange={v=>setUploadMeta(p=>({...p,category:v}))}><SelectTrigger><SelectValue placeholder="Auto"/></SelectTrigger><SelectContent>{CATEGORIES.map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
              </div>
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Event</Label>
                <Select value={uploadMeta.event} onValueChange={v=>setUploadMeta(p=>({...p,event:v}))}><SelectTrigger><SelectValue placeholder="None"/></SelectTrigger><SelectContent><SelectItem value="none">None</SelectItem>{events.map(e=><SelectItem key={e._id} value={e._id}>{e.title}</SelectItem>)}</SelectContent></Select>
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleUpload} disabled={uploading||!uploadFile} className="flex-1">{uploading?"Uploading…":"Upload"}</Button>
            <Button variant="outline" onClick={()=>{setUploadOpen(false);setUploadFile(null);}} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Modal */}
      <Dialog open={viewOpen} onOpenChange={o=>!o&&setViewOpen(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary"/>File Details</DialogTitle>
            <DialogDescription>
              View detailed information about this file including metadata, size, and associated event.
            </DialogDescription>
          </DialogHeader>
          {selected&&(()=>{const meta=getMeta(selected.mimetype);const Icon=meta.icon;return(
            <div className="space-y-4 py-2">
              <div className={`h-40 rounded-xl flex items-center justify-center ${meta.bg}`}>
                {selected.mimetype?.startsWith("image/")?<img src={`${BASE}${selected.url}`} alt={selected.originalName} className="h-full w-full object-contain rounded-xl"/>:<Icon className={`h-16 w-16 ${meta.color}`}/>}
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-xs text-muted-foreground">File Name</p><p className="font-medium truncate">{selected.originalName}</p></div>
                <div><p className="text-xs text-muted-foreground">Type</p><p className="font-medium">{meta.label}</p></div>
                <div><p className="text-xs text-muted-foreground">Size</p><p className="font-medium">{formatSize(selected.size)}</p></div>
                <div><p className="text-xs text-muted-foreground">Category</p><p className="font-medium">{selected.category||"-"}</p></div>
                <div><p className="text-xs text-muted-foreground">Uploaded</p><p className="font-medium">{formatDate(selected.createdAt)}</p></div>
                <div><p className="text-xs text-muted-foreground">By</p><p className="font-medium">{selected.uploadedBy?.name||"-"}</p></div>
                {selected.event?.title&&<div className="col-span-2"><p className="text-xs text-muted-foreground">Event</p><p className="font-medium">{selected.event.title}</p></div>}
                {selected.description&&<div className="col-span-2"><p className="text-xs text-muted-foreground">Description</p><p className="font-medium">{selected.description}</p></div>}
              </div>
            </div>
          );})()}
          <DialogFooter className="flex gap-2">
            <Button onClick={()=>handleDownload(selected)} className="flex-1"><Download className="h-4 w-4 mr-2"/>Download</Button>
            <Button variant="outline" onClick={()=>setViewOpen(false)} className="flex-1">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={editOpen} onOpenChange={o=>!o&&setEditOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary"/>Edit File Info</DialogTitle>
            <DialogDescription>
              Update the file information including description, category, and associated event.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div><Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Description</Label><Input value={editForm.description} onChange={e=>setEditForm(p=>({...p,description:e.target.value}))} placeholder="Description…"/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Category</Label><Select value={editForm.category} onValueChange={v=>setEditForm(p=>({...p,category:v}))}><SelectTrigger><SelectValue placeholder="Select…"/></SelectTrigger><SelectContent>{CATEGORIES.map(c=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div><Label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block">Event</Label><Select value={editForm.event} onValueChange={v=>setEditForm(p=>({...p,event:v}))}><SelectTrigger><SelectValue placeholder="None"/></SelectTrigger><SelectContent><SelectItem value="none">None</SelectItem>{events.map(e=><SelectItem key={e._id} value={e._id}>{e.title}</SelectItem>)}</SelectContent></Select></div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button onClick={handleEdit} disabled={saving} className="flex-1">{saving?"Saving…":"Save Changes"}</Button>
            <Button variant="outline" onClick={()=>setEditOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Modal */}
      <Dialog open={deleteOpen} onOpenChange={o=>!o&&setDeleteOpen(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2"><Trash2 className="h-5 w-5"/>Delete File</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The file will be permanently removed from the system.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Permanently delete <strong className="text-foreground">{selected?.originalName}</strong>? This cannot be undone.</p>
          <DialogFooter className="flex gap-2">
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="flex-1">{saving?"Deleting…":"Delete"}</Button>
            <Button variant="outline" onClick={()=>setDeleteOpen(false)} className="flex-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
