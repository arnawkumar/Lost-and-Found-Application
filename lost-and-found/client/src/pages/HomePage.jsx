import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  HeartHandshake,
  Lock,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import api from '../api/axios';
import ItemCard from '../components/ItemCard';
import CategoryIcon from '../components/CategoryIcon';

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalLost: 0,
    totalFound: 0,
    reunitedCount: 0,
    categoryCounts: {},
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [itemsRes, statsRes, catsRes] = await Promise.all([
          api.get('/items', { params: { limit: 6, sort: 'newest' } }),
          api.get('/items/stats'),
          api.get('/items/categories'),
        ]);
        if (!active) return;
        setRecentItems(itemsRes.data.items || []);
        setStats(statsRes.data);
        setCategories(catsRes.data.categories || []);
      } catch {
        // Keep graceful empty state
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : '/browse');
  };

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
        <div className="absolute inset-0 pointer-events-none opacity-30">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 right-0 w-96 h-96 bg-violet-500 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold mb-6 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Community-Powered Recovery &amp; Privacy-First Messaging
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Lost Something? Found Something? Let&apos;s Reunite!
            </h1>

            <p className="mt-6 text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Post misplaced belongings or found items in seconds, filter across neighborhoods and categories, and message safely in-app without exposing your Gmail address.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-9 max-w-2xl mx-auto flex flex-col sm:flex-row gap-3 p-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl"
            >
              <div className="flex-1 flex items-center gap-3 px-3.5">
                <Search className="w-5 h-5 text-indigo-200 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search phones, wallets, keys, locations..."
                  className="w-full py-2.5 bg-transparent text-white placeholder:text-slate-300 text-sm sm:text-base outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm transition-colors shadow-lg shadow-indigo-500/30 shrink-0"
              >
                Search Items
              </button>
            </form>

            {/* Two Prominent CTA Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/report-lost"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all hover:-translate-y-0.5"
              >
                <FilePlus2 className="w-5 h-5" />
                Report Lost Item
              </Link>
              <Link
                to="/report-found"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all hover:-translate-y-0.5"
              >
                <HeartHandshake className="w-5 h-5" />
                Report Found Item
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-lg shadow-slate-200/40 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Lost Items</p>
              <p className="font-display text-3xl font-extrabold text-slate-900">{stats.totalLost}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-lg shadow-slate-200/40 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Search className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Found Items</p>
              <p className="font-display text-3xl font-extrabold text-slate-900">{stats.totalFound}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-lg shadow-slate-200/40 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Successfully Reunited</p>
              <p className="font-display text-3xl font-extrabold text-indigo-600">{stats.reunitedCount}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-300">
              Browse by Category
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Find Items Faster
            </h2>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Explore all categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {categories.map((cat) => {
            const count = stats.categoryCounts?.[cat.name] || 0;
            return (
              <Link
                key={cat._id || cat.name}
                to={`/browse?category=${encodeURIComponent(cat.name)}`}
                className="group bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all flex flex-col items-start"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors mb-3.5">
                  <CategoryIcon iconName={cat.icon} categoryName={cat.name} className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {count} {count === 1 ? 'listing' : 'listings'}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Uploaded Items */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-300">
              Latest Community Posts
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Recently Uploaded Lost &amp; Found Items
            </h2>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all items <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 h-96 animate-pulse" />
            ))}
          </div>
        ) : recentItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-slate-600 font-medium">No items have been posted yet.</p>
            <Link
              to="/report-lost"
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Be the first to report an item
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-indigo-50 via-white to-violet-50 rounded-3xl border border-indigo-100 p-8 sm:p-12 lg:p-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Simple &amp; Secure Process
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              How Lost &amp; Found Works
            </h2>
            <p className="text-slate-600 mt-3 text-sm sm:text-base">
              Three straightforward steps to post, verify ownership, and reunite belongings safely.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-display font-extrabold text-lg flex items-center justify-center mb-5">
                1
              </div>
              <h3 className="text-lg font-bold text-slate-900">Report in Seconds</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Sign in with Google or email and submit photos, location, date, and unique identifying hints for any lost or found item.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white font-display font-extrabold text-lg flex items-center justify-center mb-5">
                2
              </div>
              <h3 className="text-lg font-bold text-slate-900">Smart Search &amp; Match</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Browse real-time listings filtered by Lost or Found status, category, location, and date range to spot potential matches immediately.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-display font-extrabold text-lg flex items-center justify-center mb-5">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Private In-App Contact</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Message posters directly inside Lost &amp; Found without ever revealing your personal Gmail address. Verify details and mark items reunited!
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
