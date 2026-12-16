import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  Flag,
  FolderPlus,
  Layers,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import api, { resolveImageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('posts');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPosts: 0,
    lostPosts: 0,
    foundPosts: 0,
    reunitedItems: 0,
    pendingReports: 0,
    totalCategories: 0,
  });

  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // New Category Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Package');

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, postsRes, usersRes, reportsRes, catsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/items'),
        api.get('/admin/users'),
        api.get('/admin/reports'),
        api.get('/admin/categories'),
      ]);
      setStats(statsRes.data);
      setPosts(postsRes.data.items || []);
      setUsers(usersRes.data.users || []);
      setReports(reportsRes.data.reports || []);
      setCategories(catsRes.data.categories || []);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDeletePost = async (itemId) => {
    if (!window.confirm('Delete this post permanently as admin?')) return;
    await api.delete(`/admin/items/${itemId}`);
    loadAll();
  };

  const handleResolveReport = async (reportId, options) => {
    await api.patch(`/admin/reports/${reportId}`, options);
    loadAll();
  };

  const handleToggleBlockUser = async (target) => {
    await api.patch(`/admin/users/${target._id}`, { isBlocked: !target.isBlocked });
    loadAll();
  };

  const handleToggleAdminRole = async (target) => {
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    await api.patch(`/admin/users/${target._id}`, { role: nextRole });
    loadAll();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await api.post('/admin/categories', {
      name: newCatName.trim(),
      description: newCatDesc.trim(),
      icon: newCatIcon,
    });
    setNewCatName('');
    setNewCatDesc('');
    loadAll();
  };

  const handleToggleCategory = async (cat) => {
    await api.put(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
    loadAll();
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category?')) return;
    await api.delete(`/admin/categories/${catId}`);
    loadAll();
  };

  const filteredPosts = posts.filter(
    (p) =>
      p.itemName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" /> Admin Control Center
          </span>
          <h1 className="font-display text-3xl font-extrabold text-white mt-2">
            Platform Moderation &amp; Analytics
          </h1>
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter posts or users..."
          className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white w-full sm:w-72 focus:ring-2 focus:ring-indigo-500 outline-none"
        />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-2">
            {stats.totalUsers}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total Posts</span>
            <Layers className="w-4 h-4 text-violet-600" />
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-900 mt-2">
            {stats.totalPosts}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.lostPosts} Lost &bull; {stats.foundPosts} Found
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Reunited Items</span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-3xl font-extrabold text-emerald-600 mt-2">
            {stats.reunitedItems}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Pending Reports</span>
            <Flag className="w-4 h-4 text-rose-600" />
          </div>
          <p className="font-display text-3xl font-extrabold text-rose-600 mt-2">
            {stats.pendingReports}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'posts', label: `All Posts (${posts.length})` },
          { id: 'reports', label: `Reported Content (${reports.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'categories', label: `Categories (${categories.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Posts Table */}
      {activeTab === 'posts' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Item</th>
                <th className="px-5 py-3.5">Type / Status</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Posted By</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPosts.map((post) => (
                <tr key={post._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(post.imageUrl) || 'https://placehold.co/80x80?text=Item'}
                        alt={post.itemName}
                        className="w-11 h-11 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div>
                        <p className="font-bold text-slate-900">{post.itemName}</p>
                        <p className="text-xs text-slate-500">{post.location}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase mr-1.5 ${
                        post.type === 'lost'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {post.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">{post.status}</span>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{post.category}</td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">{post.userId?.name}</p>
                    <p className="text-xs text-slate-500">{post.userId?.email}</p>
                  </td>
                  <td className="px-5 py-4 text-right space-x-2">
                    <Link
                      to={`/items/${post._id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reported Content */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
              No reported content yet.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        rep.status === 'pending'
                          ? 'bg-rose-100 text-rose-700'
                          : rep.status === 'action_taken'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rep.status}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{rep.reason}</span>
                  </div>
                  <p className="text-sm text-slate-700">
                    Reported Post:{' '}
                    <strong>{rep.itemId?.itemName || 'Post already removed'}</strong>
                  </p>
                  {rep.details && <p className="text-xs text-slate-600">Notes: {rep.details}</p>}
                  <p className="text-xs text-slate-400">
                    Reported by {rep.reporterId?.name} ({rep.reporterId?.email})
                  </p>
                </div>

                {rep.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep._id, { status: 'dismissed' })}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Dismiss Report
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep._id, { deleteItem: true })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Delete Reported Post
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Users Table */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const isSelf = u._id === currentUser?._id;
                return (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-bold text-slate-900">{u.name}</td>
                    <td className="px-5 py-4 text-slate-600">{u.email}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                          u.role === 'admin'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {u.isBlocked ? (
                        <span className="text-xs font-bold text-rose-600">Suspended</span>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600">Active</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      {!isSelf && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleAdminRole(u)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {u.role === 'admin' ? 'Make User' : 'Make Admin'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBlockUser(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                              u.isBlocked
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {u.isBlocked ? 'Unblock' : 'Suspend'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Categories Management */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit"
          >
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-indigo-600" />
              Add New Category
            </h3>
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Category name (e.g. Headphones)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="text"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Short description"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select
              value={newCatIcon}
              onChange={(e) => setNewCatIcon(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none"
            >
              {[
                'Package',
                'Smartphone',
                'Laptop',
                'Wallet',
                'Briefcase',
                'FileText',
                'KeyRound',
                'Watch',
                'Gem',
                'Shirt',
              ].map((ic) => (
                <option key={ic} value={ic}>
                  Icon: {ic}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
            >
              Create Category
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
            {categories.map((cat) => (
              <div key={cat._id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-900">{cat.name}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        cat.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{cat.description || cat.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleCategory(cat)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {cat.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
