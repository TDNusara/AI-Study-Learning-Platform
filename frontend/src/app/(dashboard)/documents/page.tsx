'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  UploadCloud, 
  Plus, 
  Search, 
  Trash2, 
  Download, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Loader2, 
  Filter, 
  File, 
  BookOpen,
  ArrowRight,
  RotateCw
} from 'lucide-react';
import { documentService } from '@/services/documentService';
import { subjectService } from '@/services/subjectService';
import { Document, DocumentStatus } from '@/types/document';
import { Subject } from '@/types/subject';

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const getFileTypeColor = (fileType: string) => {
  switch (fileType.toLowerCase()) {
    case 'pdf':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'docx':
    case 'doc':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'pptx':
    case 'ppt':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getStatusBadge = (status: DocumentStatus) => {
  switch (status) {
    case 'COMPLETED':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          Ready for AI
        </span>
      );
    case 'PROCESSING':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
          Vectorizing...
        </span>
      );
    case 'FAILED':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
          <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
          Failed
        </span>
      );
    case 'PENDING':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
          <Clock className="h-3.5 w-3.5 text-amber-600" />
          Pending Ingestion
        </span>
      );
  }
};

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Upload modal & form states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    try {
      const [docs, subs] = await Promise.all([
        documentService.getAll(selectedSubjectFilter === 'ALL' ? undefined : selectedSubjectFilter),
        subjectService.getAll(),
      ]);
      setDocuments(docs);
      setSubjects(subs);
      if (subs.length > 0 && !selectedSubjectId) {
        setSelectedSubjectId(subs[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const [reprocessingId, setReprocessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [selectedSubjectFilter]);

  // Auto-poll when any document is pending or processing
  useEffect(() => {
    const isProcessing = documents.some(
      (d) => d.status === 'PENDING' || d.status === 'PROCESSING'
    );
    if (!isProcessing) return;

    const timer = setInterval(() => {
      fetchData();
    }, 2500);

    return () => clearInterval(timer);
  }, [documents]);

  const handleReprocess = async (docId: string) => {
    try {
      setReprocessingId(docId);
      await documentService.reprocess(docId);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to reprocess document');
    } finally {
      setReprocessingId(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      handleFileSelected(file);
    }
  };

  const handleFileSelected = (file: File) => {
    setSelectedFile(file);
    if (!customTitle) {
      // Pre-fill clean title removing extension
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setCustomTitle(nameWithoutExt);
    }
    setUploadError(null);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a file to upload');
      return;
    }
    if (!selectedSubjectId) {
      setUploadError('Please select a subject for this document');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      await documentService.upload(
        selectedFile,
        selectedSubjectId,
        customTitle.trim() || undefined,
        (pct) => setUploadProgress(pct)
      );

      // Reset form and close
      setSelectedFile(null);
      setCustomTitle('');
      setIsUploadOpen(false);
      await fetchData();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This will permanently remove the file.`)) {
      return;
    }

    try {
      await documentService.delete(id);
      setDocuments(documents.filter((d) => d.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete document');
    }
  };

  const handleDownload = async (doc: Document) => {
    try {
      await documentService.download(doc.id, doc.fileName);
    } catch (err: any) {
      alert(err.message || 'Failed to download document');
    }
  };

  const filteredDocuments = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (doc.subject?.name && doc.subject.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Documents Library</h1>
          <p className="mt-1 text-sm text-slate-500">
            Upload course slides, handouts, and notes for AI-powered RAG search
          </p>
        </div>

        <button
          onClick={() => {
            setUploadError(null);
            setIsUploadOpen(true);
          }}
          disabled={subjects.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 transition self-start sm:self-auto"
        >
          <UploadCloud className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {/* Warning if no subjects */}
      {subjects.length === 0 && !loading && (
        <div className="flex items-center justify-between rounded-2xl bg-amber-50 p-5 border border-amber-200">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-amber-600 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-amber-900">No subjects created yet</h3>
              <p className="text-xs text-amber-700">
                You must create at least one subject before uploading study materials.
              </p>
            </div>
          </div>
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition"
          >
            Create Subject First
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by title or filename..."
            className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none w-full sm:w-56"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Documents Grid / Table */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse" />
          ))}
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4">
            <FileText className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {searchQuery ? 'No documents match your query' : 'No documents uploaded yet'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-sm">
            {searchQuery
              ? 'Try adjusting your search terms or filter.'
              : 'Upload course slides, syllabus, or lecture PDFs to begin.'}
          </p>
          {!searchQuery && subjects.length > 0 && (
            <button
              onClick={() => setIsUploadOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
            >
              <UploadCloud className="h-4 w-4" />
              Upload First Document
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((doc) => (
            <div
              key={doc.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${getFileTypeColor(
                      doc.fileType
                    )}`}
                  >
                    {doc.fileType}
                  </span>
                  {getStatusBadge(doc.status)}
                </div>

                <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-2">
                  {doc.title}
                </h3>
                <p className="mt-1 text-xs text-slate-400 truncate" title={doc.fileName}>
                  {doc.fileName}
                </p>

                {doc.subject && (
                  <div className="mt-3 flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: doc.subject.colorCode }}
                    />
                    <span className="text-xs font-semibold text-slate-600">
                      {doc.subject.name}
                    </span>
                  </div>
                )}

                {doc.status === 'FAILED' && doc.errorMessage && (
                  <div className="mt-3 rounded-lg bg-rose-50 p-2 text-[11px] text-rose-700 border border-rose-200 line-clamp-2" title={doc.errorMessage}>
                    ⚠️ {doc.errorMessage}
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span>{formatFileSize(doc.fileSizeBytes)}</span>
                  {doc.pageCount > 0 && <span>&bull; {doc.pageCount} pgs</span>}
                </div>

                <div className="flex items-center gap-1">
                  {doc.status === 'FAILED' && (
                    <button
                      onClick={() => handleReprocess(doc.id)}
                      disabled={reprocessingId === doc.id}
                      title="Retry Ingestion"
                      className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition"
                    >
                      {reprocessingId === doc.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RotateCw className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => handleDownload(doc)}
                    title="Download original file"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id, doc.title)}
                    title="Delete document"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal Dialog */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">Upload Course Material</h2>
              <button
                onClick={() => setIsUploadOpen(false)}
                disabled={uploading}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                ✕
              </button>
            </div>

            {uploadError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/50'
                    : selectedFile
                    ? 'border-emerald-400 bg-emerald-50/30'
                    : 'border-slate-300 hover:border-blue-400 bg-slate-50/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.pptx,.ppt,.txt"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileSelected(e.target.files[0]);
                    }
                  }}
                />

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 mb-3">
                  <UploadCloud className="h-6 w-6" />
                </div>

                {selectedFile ? (
                  <div>
                    <p className="text-sm font-bold text-slate-900 truncate max-w-xs">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatFileSize(selectedFile.size)} &bull; Click or drop to replace
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Drop course file here, or <span className="text-blue-600">browse</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Supports PDF, DOCX, PPTX, TXT (Max 25 MB)
                    </p>
                  </div>
                )}
              </div>

              {/* Subject Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700">Target Subject *</label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title Override */}
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Document Title (Optional)
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Chapter 4 - Memory Virtualization"
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Upload Progress Bar */}
              {uploading && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Uploading file...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  disabled={uploading}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-4 w-4" />
                      Upload Document
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
