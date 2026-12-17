import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  Flag,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import api, { resolveImageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import CategoryIcon from '../components/CategoryIcon';
import ReportPostModal from '../components/ReportPostModal';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const { user, refreshNotifications } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showMessageBox, setShowMessageBox] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgFeedback, setMsgFeedback] = useState({ type: '', text: '', conversationId: '' });

  const [showReportModal, setShowReportModal] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [itemHelpers, setItemHelpers] = useState([]);
  const [selectedHelperId, setSelectedHelperId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/items/${id}`)
      .then((res) => {
        if (active) setItem(res.data.item);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Item not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isOwner = Boolean(user && item?.userId?._id === user._id);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isOwner || !item || item.status !== 'active') {
      setItemHelpers([]);
      return undefined;
    }

    let active = true;
    api
      .get('/messages/conversations', { params: { itemId: item._id } })
      .then(({ data }) => {
        if (!active) return;
        const helpers = (data.conversations || [])
          .flatMap((conversation) => conversation.participants || [])
          .filter((person) => person._id.toString() !== user._id.toString());
        setItemHelpers([...new Map(helpers.map((person) => [person._id, person])).values()]);
      })
      .catch(() => {
        if (active) setItemHelpers([]);
      });

    return () => {
      active = false;
    };
  }, [isOwner, item?._id, item?.status, user?._id]);

  const handleToggleReunite = async () => {
    setActionBusy(true);
    try {
      const { data } = await api.patch(
        `/items/${item._id}/reunite`,
        selectedHelperId ? { helperId: selectedHelperId } : {}
      );
      setItem(data.item);
      setSelectedHelperId('');
      if (data.coinsAwarded) alert(data.message);
      refreshNotifications();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update item status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this post?')) return;
    setActionBusy(true);
    try {
      await api.delete(`/items/${item._id}`);
      navigate('/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete item.');
      setActionBusy(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSendingMsg(true);
    setMsgFeedback({ type: '', text: '', conversationId: '' });

    try {
      const { data } = await api.post('/messages', {
        itemId: item._id,
        receiverId: item.userId._id,
        content: messageText.trim(),
      });
      setMessageText('');
      setMsgFeedback({
        type: 'success',
        text: 'Message sent securely! You can continue chatting in your Dashboard Messages.',
        conversationId: data.conversationId,
      });
      refreshNotifications();
    } catch (err) {
      setMsgFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send message.',
        conversationId: '',
      });
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-[520px] rounded-3xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">Item Unavailable</h2>
        <p className="text-slate-600 mt-2">{error || 'This listing may have been removed.'}</p>
        <Link
          to="/browse"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Browse
        </Link>
      </div>
    );
  }

  const isLost = item.type === 'lost';
  const isReunited = item.status === 'reunited';
  const imgSrc = resolveImageUrl(item.imageUrl);
  const poster = item.userId || {};

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/browse"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Browse Items
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Large Item Image */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm">
          <div className="relative aspect-[4/3] bg-slate-100">
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={item.itemName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-gradient-to-br from-slate-100 to-indigo-50">
                <CategoryIcon categoryName={item.category} className="w-20 h-20 text-indigo-300 mb-3" />
                <p className="text-sm font-medium">No image uploaded for this item</p>
              </div>
            )}

            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow ${
                  isLost ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {isLost ? 'Lost Item' : 'Found Item'}
              </span>
              {isReunited ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-600 text-white shadow">
                  <CheckCircle2 className="w-4 h-4" />
                  Successfully Reunited
                </span>
              ) : (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow">
                  Active Report
                </span>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">
                <Tag className="w-3.5 h-3.5" />
                {item.category}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {item.itemName}
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    {isLost ? 'Location Lost' : 'Location Found'}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{item.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    {isLost ? 'Date Lost' : 'Date Found'}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {new Date(item.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Item Condition</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{item.condition || 'Unknown'}</p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                Description
              </h2>
              <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                {item.description}
              </p>
            </div>

            {item.additionalDetails && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                <h2 className="text-sm font-bold text-amber-900 mb-1">
                  Additional Identifying Information
                </h2>
                <p className="text-sm text-amber-900/90 leading-relaxed whitespace-pre-line">
                  {item.additionalDetails}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Poster Info & Contact System */}
        <div className="lg:col-span-5 space-y-6">
          {/* Posted By Card */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Posted By
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <Lock className="w-3 h-3" /> Email Protected
              </span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={
                  resolveImageUrl(poster.profileImage) ||
                  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(poster.name || 'User')}`
                }
                alt={poster.name}
                className="w-14 h-14 rounded-2xl object-cover bg-indigo-50 border border-slate-200"
              />
              <div>
                <h3 className="text-lg font-bold text-slate-900">{poster.name || 'Community Member'}</h3>
                <p className="text-xs text-slate-500">
                  Member since{' '}
                  {poster.createdAt
                    ? new Date(poster.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        year: 'numeric',
                      })
                    : '2026'}
                </p>
                {poster.bio && <p className="text-xs text-slate-600 mt-1">{poster.bio}</p>}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Contact preference: <strong className="text-slate-900">{item.contactPreference}</strong>
              </span>
            </div>

            {/* Owner or Contact Actions */}
            {isOwner || isAdmin ? (
              <div className="space-y-3 pt-1">
                {isOwner && (
                  <>
                    {!isReunited && item.rewardedTo && (
                      <p className="text-xs text-emerald-700">
                        The 100 Super Coin helper reward has already been claimed.
                      </p>
                    )}
                    {!isReunited && !item.rewardedTo && itemHelpers.length > 0 && (
                      <label className="block text-xs font-medium text-slate-600">
                        Reward a helper with 100 Super Coins (optional)
                        <select
                          value={selectedHelperId}
                          onChange={(e) => setSelectedHelperId(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700"
                        >
                          <option value="">No helper selected</option>
                          {itemHelpers.map((helper) => (
                            <option key={helper._id} value={helper._id}>{helper.name}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleToggleReunite}
                      className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm transition-colors ${
                        isReunited
                          ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isReunited ? 'Reopen as Active' : 'Mark as Successfully Reunited'}
                    </button>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to={`/items/${item._id}/edit`}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit Post
                  </Link>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleDelete}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-sm hover:bg-rose-100"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                {user ? (
                  <button
                    type="button"
                    onClick={() => setShowMessageBox((prev) => !prev)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 transition-all"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {isLost ? 'Contact Owner' : 'Contact Finder'}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: `/items/${item._id}` }}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/25"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Sign In to Contact {isLost ? 'Owner' : 'Finder'}
                  </Link>
                )}

                {user && (
                  <button
                    type="button"
                    onClick={() => setShowReportModal(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 text-xs font-semibold transition-colors"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report inappropriate or fake post
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Inline In-App Messaging Composer */}
          {showMessageBox && user && !isOwner && (
            <div className="bg-white rounded-3xl border border-indigo-200 p-6 shadow-md space-y-4">
              <div className="flex items-center gap-2 text-indigo-700">
                <MessageSquare className="w-5 h-5" />
                <h3 className="font-bold text-slate-900">
                  Send Private In-App Message
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Only you and {poster.name} can read this conversation. Your Gmail remains private.
              </p>

              {msgFeedback.text && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-medium ${
                    msgFeedback.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
                  }`}
                >
                  <p>{msgFeedback.text}</p>
                  {msgFeedback.conversationId && (
                    <Link
                      to={`/dashboard?tab=messages&conversation=${msgFeedback.conversationId}`}
                      className="inline-block mt-2 font-bold underline text-emerald-900"
                    >
                      Open Conversation History &rarr;
                    </Link>
                  )}
                </div>
              )}

              <form onSubmit={handleSendMessage} className="space-y-3">
                <textarea
                  rows={4}
                  required
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={`Hi ${poster.name}, I'm reaching out about "${item.itemName}"...`}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-sm transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {sendingMsg ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {showReportModal && (
        <ReportPostModal
          itemId={item._id}
          itemName={item.itemName}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
