'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Users,
  FileText,
  HelpCircle,
  Layers,
  Database,
  Search,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Trash2,
  Shield,
  Loader2,
  HardDrive,
  Activity,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { adminService } from '../../../services/adminService';
import {
  PlatformMetrics,
  AdminUserItem,
  AdminDocumentItem,
} from '../../../types/admin';

export default function AdminPage() {
  const { user } = useAuthStore();

  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [documents, setDocuments] = useState<AdminDocumentItem[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'documents'>('users');
  const [searchUser, setSearchUser] = useState('');
  const [docStatusFilter, setDocStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [reindexingDocId, setReindexingDocId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [metricsData, usersData, docsData] = await Promise.all([
        adminService.getMetrics(),
        adminService.getUsers(1, 50, searchUser),
        adminService.getDocuments(
          1,
          50,
          docStatusFilter === 'ALL' ? undefined : docStatusFilter
        ),
      ]);
      setMetrics(metricsData);
      setUsers(usersData.users);
      setDocuments(docsData.documents);
    } catch (err) {
      console.error('Failed to load admin telemetry', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadData();
    }
  }, [user, docStatusFilter]);

  // Handle Role Change
  const handleToggleRole = async (targetUser: AdminUserItem) => {
    const newRole = targetUser.role === 'ADMIN' ? 'STUDENT' : 'ADMIN';
    if (!confirm(`Are you sure you want to change ${targetUser.email}'s role to ${newRole}?`)) {
      return;
    }

    try {
      await adminService.updateRole(targetUser.id, newRole);
      setActionMessage(`Updated ${targetUser.email} to ${newRole}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update role');
    }
  };

  // Handle Delete User
  const handleDeleteUser = async (targetUser: AdminUserItem) => {
    if (
      !confirm(
        `Are you sure you want to permanently delete user ${targetUser.email}? This will delete all their subjects, documents, and study data.`
      )
    ) {
      return;
    }

    try {
      await adminService.deleteUser(targetUser.id);
      setActionMessage(`Deleted user ${targetUser.email}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete user');
    }
  };

  // Handle Document Reindexing
  const handleReindex = async (docId: string) => {
    try {
      setReindexingDocId(docId);
      await adminService.reindexDocument(docId);
      setActionMessage('Document reindexing triggered successfully');
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to reindex document');
    } finally {
      setReindexingDocId(null);
    }
  };

  // If not admin, render Access Denied guard
  if (user && user.role !== 'ADMIN') {
    return (
      <div className="max-w-md mx-auto text-center py-16 bg-white rounded-3xl border border-rose-200 p-8 shadow-sm">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Admin Access Required</h2>
        <p className="text-sm text-slate-500 mb-6">
          Your account is registered as a <strong>STUDENT</strong>. You do not have permissions to
          access platform administrative telemetry.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 mb-2">
            <Shield className="w-3.5 h-3.5" />
            Platform Administration
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            System Control & Telemetry
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage users, view storage consumption, inspect RAG embeddings, and monitor pipeline health.
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Refresh Telemetry
        </button>
      </div>

      {actionMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span>✓ {actionMessage}</span>
          <button onClick={() => setActionMessage('')} className="text-emerald-600 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Metrics Overview Cards */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Users */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Users
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-black text-slate-900">
                {metrics.users.total}
              </span>
              <span className="text-xs font-semibold text-slate-500">accounts</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>👨‍🎓 Students: <strong>{metrics.users.students}</strong></span>
              <span>🛡️ Admins: <strong>{metrics.users.admins}</strong></span>
            </div>
          </div>

          {/* Storage & RAG Chunks */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Storage & Vectors
              </span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <HardDrive className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-black text-slate-900">
                {metrics.content.storageSizeMB}
              </span>
              <span className="text-xs font-semibold text-slate-500">MB stored</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>📄 Docs: <strong>{metrics.content.documents}</strong></span>
              <span>🧩 Chunks: <strong>{metrics.content.chunks}</strong></span>
            </div>
          </div>

          {/* Quiz Engine Usage */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Quizzes Generated
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <HelpCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-black text-slate-900">
                {metrics.learning.quizzes}
              </span>
              <span className="text-xs font-semibold text-slate-500">quizzes</span>
            </div>
            <p className="text-xs text-slate-500">
              <strong>{metrics.learning.quizAttempts}</strong> completed student attempts
            </p>
          </div>

          {/* System Health */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                System Health
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl font-black text-emerald-600">
                {metrics.system.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate" title={metrics.system.database}>
              {metrics.system.database}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              activeTab === 'users'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            User Accounts ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 text-sm font-bold border-b-2 transition ${
              activeTab === 'documents'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            System Documents & Pipeline ({documents.length})
          </button>
        </div>
      </div>

      {/* TAB 1: USERS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <span className="text-xs text-slate-400">
              Showing {users.length} registered accounts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50/70 border-b border-slate-100 uppercase text-[10px] font-bold text-slate-400 tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Subjects</th>
                  <th className="py-3.5 px-4">Docs</th>
                  <th className="py-3.5 px-4">Quizzes Taken</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{u.firstName} {u.lastName}</div>
                      <div className="text-[11px] text-slate-400 font-normal">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          u.role === 'ADMIN'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {u._count?.subjects || 0}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {u._count?.documents || 0}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {u._count?.quizAttempts || 0}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleRole(u)}
                        className="px-2.5 py-1 text-[11px] font-semibold border border-slate-200 rounded-lg hover:bg-slate-100 transition text-slate-700"
                      >
                        {u.role === 'ADMIN' ? 'Demote' : 'Promote'}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Delete user"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SYSTEM DOCUMENTS & PIPELINE */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Status Filter:</span>
              <select
                value={docStatusFilter}
                onChange={(e) => setDocStatusFilter(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1 font-medium text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="PROCESSING">Processing</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
            <span className="text-xs text-slate-400">
              Showing {documents.length} course documents
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50/70 border-b border-slate-100 uppercase text-[10px] font-bold text-slate-400 tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Document Title</th>
                  <th className="py-3.5 px-4">Owner</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Size</th>
                  <th className="py-3.5 px-4">Pages</th>
                  <th className="py-3.5 px-4">Chunks</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-semibold text-slate-900 truncate max-w-[200px]">
                      {doc.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {doc.user?.email || 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded text-white"
                        style={{ backgroundColor: doc.subject?.colorCode || '#6366F1' }}
                      >
                        {doc.subject?.name || 'Subject'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {(doc.fileSizeBytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {doc.pageCount}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-bold">
                      {doc._count?.chunks || 0}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                          doc.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : doc.status === 'PROCESSING'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : doc.status === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleReindex(doc.id)}
                        disabled={reindexingDocId === doc.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg transition disabled:opacity-50"
                      >
                        {reindexingDocId === doc.id ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Indexing...
                          </>
                        ) : (
                          <>
                            <RotateCw className="w-3 h-3" />
                            Reindex
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
