import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Coins,
  Edit3,
  Eye,
  HeartHandshake,
  LogOut,
  MessageSquare,
  PlusCircle,
  Search,
  Send,
  Settings,
  Trash2,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import api, { resolveImageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'profile', label: 'My Profile', icon: UserIcon },
  { id: 'lost', label: 'My Lost Items', icon: Search },
  { id: 'found', label: 'My Found Items', icon: HeartHandshake },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Account Settings', icon: Settings },
];

export default function DashboardPage() {
  const {
    user,
    setUser,
    logout,
    unreadNotifications,
    unreadMessages,
    refreshNotifications,
    refreshProfile,
  } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('tab') || 'profile';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Items state
  const [myItems, setMyItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);

  // Messaging state
  const [conversations, setConversations] = useState([]);
  const [selectedConvoId, setSelectedConvoId] = useState(searchParams.get('conversation') || '');
  const [activeConvo, setActiveConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [personQuery, setPersonQuery] = useState('');
  const [people, setPeople] = useState([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [newMessageText, setNewMessageText] = useState('');
  const [newMessageError, setNewMessageError] = useState('');
  const [sendingNewMessage, setSendingNewMessage] = useState(false);
  const [selectedHelpers, setSelectedHelpers] = useState({});

  // Notifications state
  const [notifications, setNotifications] = useState([]);

  // Settings state
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [defaultContactPreference, setDefaultContactPreference] = useState(
    user?.defaultContactPreference || 'In-App Messaging'
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [settingsMsg, setSettingsMsg] = useState({ type: '', text: '' });
  const [savingSettings, setSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const convoParam = searchParams.get('conversation');
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
    if (convoParam) {
      setSelectedConvoId(convoParam);
    }
  }, [searchParams]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  const fetchMyItems = useCallback(async () => {
    setItemsLoading(true);
    try {
      const { data } = await api.get('/items/mine');
      setMyItems(data.items || []);
    } catch {
      // Ignore
    } finally {
      setItemsLoading(false);
    }
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/conversations');
      const list = data.conversations || [];
      setConversations(list);
      if (!selectedConvoId && list.length > 0) {
        setSelectedConvoId(list[0]._id);
      }
    } catch {
      // Ignore
    }
  }, [selectedConvoId]);

  const fetchNotificationList = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (!showNewMessage || personQuery.trim().length < 2 || selectedPerson) {
      setPeople([]);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setPeopleLoading(true);
      setNewMessageError('');
      try {
        const { data } = await api.get('/messages/people', {
          params: { q: personQuery.trim() },
        });
        if (active) setPeople(data.people || []);
      } catch (err) {
        if (active) {
          setNewMessageError(err.response?.data?.message || 'Could not search for people.');
        }
      } finally {
        if (active) setPeopleLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [personQuery, selectedPerson, showNewMessage]);

  useEffect(() => {
    fetchMyItems();
    fetchConversations();
    fetchNotificationList();
  }, [fetchMyItems, fetchConversations, fetchNotificationList]);

  useEffect(() => {
    refreshProfile();
  }, [unreadNotifications, refreshProfile]);

  useEffect(() => {
    if (!selectedConvoId) return;
    api
      .get(`/messages/conversations/${selectedConvoId}`)
      .then((res) => {
        setActiveConvo(res.data.conversation);
        setMessages(res.data.messages || []);
        refreshNotifications();
        setConversations((prev) =>
          prev.map((c) => (c._id === selectedConvoId ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch(() => {});
  }, [selectedConvoId, refreshNotifications]);

  const handleToggleReunite = async (itemId, helperId) => {
    try {
      const { data } = await api.patch(`/items/${itemId}/reunite`, helperId ? { helperId } : {});
      setMyItems((prev) => prev.map((it) => (it._id === itemId ? data.item : it)));
      setSelectedHelpers((prev) => ({ ...prev, [itemId]: '' }));
      if (data.coinsAwarded) alert(data.message);
      refreshNotifications();
      fetchNotificationList();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Delete this post permanently?')) return;
    try {
      await api.delete(`/items/${itemId}`);
      setMyItems((prev) => prev.filter((it) => it._id !== itemId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete post.');
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedConvoId) return;
    setSendingReply(true);
    try {
      const { data } = await api.post('/messages', {
        conversationId: selectedConvoId,
        content: replyText.trim(),
      });
      setMessages((prev) => [...prev, data.message]);
      setReplyText('');
      fetchConversations();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send reply.');
    } finally {
      setSendingReply(false);
    }
  };

  const handleStartConversation = async (e) => {
    e.preventDefault();
    if (!selectedPerson || !newMessageText.trim()) return;

    setSendingNewMessage(true);
    setNewMessageError('');
    try {
      const { data } = await api.post('/messages', {
        receiverId: selectedPerson._id,
        content: newMessageText.trim(),
      });
      setSelectedConvoId(data.conversationId);
      setNewMessageText('');
      setPersonQuery('');
      setSelectedPerson(null);
      setShowNewMessage(false);
      await fetchConversations();
      refreshNotifications();
    } catch (err) {
      setNewMessageError(err.response?.data?.message || 'Could not send your message.');
    } finally {
      setSendingNewMessage(false);
    }
  };

  const handleMarkNotificationRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    refreshNotifications();
  };

  const handleMarkAllRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    refreshNotifications();
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('bio', bio);
      formData.append('defaultContactPreference', defaultContactPreference);
      if (avatarFile) formData.append('image', avatarFile);

      const { data } = await api.put('/auth/profile', formData);
      setUser(data.user);
      setAvatarFile(null);
      setSettingsMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setSettingsMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not update profile.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    try {
      const { data } = await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPasswordMsg({ type: 'success', text: data.message });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err.response?.data?.message || 'Could not update password.',
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const lostItems = myItems.filter((i) => i.type === 'lost');
  const foundItems = myItems.filter((i) => i.type === 'found');
  const reunitedCount = myItems.filter((i) => i.status === 'reunited').length;

  const renderItemList = (list, typeLabel) => {
    if (itemsLoading) {
      return <div className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />;
    }
    if (list.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-slate-600 font-medium">You haven&apos;t posted any {typeLabel} items yet.</p>
          <Link
            to={typeLabel === 'lost' ? '/report-lost' : '/report-found'}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            Report {typeLabel === 'lost' ? 'Lost' : 'Found'} Item
          </Link>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {list.map((item) => (
          <div
            key={item._id}
            className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between shadow-sm"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                {item.imageUrl ? (
                  <img
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.itemName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                    No photo
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                      item.type === 'lost'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {item.type}
                  </span>
                  {item.status === 'reunited' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                      <CheckCircle2 className="w-3 h-3" /> Reunited
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                      Active
                    </span>
                  )}
                  <span className="text-xs text-slate-500">{item.category}</span>
                </div>
                <h3 className="font-bold text-slate-900 truncate">{item.itemName}</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {item.location} &bull; {new Date(item.date).toLocaleDateString()}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Condition: {item.condition || 'Unknown'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Posted {new Date(item.createdAt).toLocaleDateString()}
                  {item.updatedAt && item.updatedAt !== item.createdAt
                    ? ` · Updated ${new Date(item.updatedAt).toLocaleDateString()}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              <Link
                to={`/items/${item._id}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="w-3.5 h-3.5" /> View
              </Link>
              <Link
                to={`/items/${item._id}/edit`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </Link>
              <button
                type="button"
                onClick={() => handleToggleReunite(item._id, selectedHelpers[item._id])}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                  item.status === 'reunited'
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {item.status === 'reunited' ? 'Reopen' : 'Mark Reunited'}
              </button>
              <button
                type="button"
                onClick={() => handleDeleteItem(item._id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
            {item.status === 'active' && item.rewardedTo && (
              <p className="w-full text-right text-xs text-emerald-700">
                The 100 Super Coin helper reward has already been claimed.
              </p>
            )}
            {item.status === 'active' && !item.rewardedTo && (() => {
              const eligibleHelpers = conversations
                .filter((convo) => convo.itemId?._id === item._id)
                .flatMap((convo) => convo.participants || [])
                .filter((person) => person._id !== user._id);
              const uniqueHelpers = [...new Map(eligibleHelpers.map((person) => [person._id, person])).values()];
              if (!uniqueHelpers.length) return null;
              return (
                <label className="w-full sm:w-auto text-xs text-slate-500">
                  Reward a helper
                  <select
                    value={selectedHelpers[item._id] || ''}
                    onChange={(e) =>
                      setSelectedHelpers((prev) => ({ ...prev, [item._id]: e.target.value }))
                    }
                    className="ml-2 max-w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700"
                  >
                    <option value="">No helper selected</option>
                    {uniqueHelpers.map((person) => (
                      <option key={person._id} value={person._id}>{person.name}</option>
                    ))}
                  </select>
                </label>
              );
            })()}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <img
                src={
                  resolveImageUrl(user?.profileImage) ||
                  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user?.name || 'U')}`
                }
                alt={user?.name}
                className="w-12 h-12 rounded-2xl object-cover bg-indigo-50"
              />
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
            </div>

            <nav className="mt-4 space-y-1">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const badge =
                  tab.id === 'messages'
                    ? unreadMessages
                    : tab.id === 'notifications'
                      ? unreadNotifications
                      : 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchTab(tab.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      activeTab === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </span>
                    {badge > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          activeTab === tab.id
                            ? 'bg-white text-indigo-600'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors mt-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Panel */}
        <section className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="flex items-center gap-5">
                    <img
                      src={
                        resolveImageUrl(user?.profileImage) ||
                        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user?.name || 'U')}`
                      }
                      alt={user?.name}
                      className="w-20 h-20 rounded-3xl object-cover border-2 border-indigo-100"
                    />
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 uppercase">
                        {user?.role} Account
                      </span>
                      <h1 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                        {user?.name}
                      </h1>
                      <p className="text-sm text-slate-500">{user?.email}</p>
                      {user?.bio && <p className="text-sm text-slate-600 mt-2">{user.bio}</p>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('settings')}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                  >
                    Edit Profile
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-100">
                  <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-100">
                    <p className="text-xs font-semibold text-rose-700 uppercase">My Lost Posts</p>
                    <p className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                      {lostItems.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-xs font-semibold text-emerald-700 uppercase">My Found Posts</p>
                    <p className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                      {foundItems.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                    <p className="text-xs font-semibold text-indigo-700 uppercase">Reunited</p>
                    <p className="font-display text-2xl font-extrabold text-indigo-700 mt-1">
                      {reunitedCount}
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                    <p className="text-xs font-semibold text-amber-700 uppercase flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> Super Coins
                    </p>
                    <p className="font-display text-2xl font-extrabold text-amber-700 mt-1">
                      {user?.superCoins || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold text-slate-900">Recent My Posts</h2>
                  <div className="flex gap-2">
                    <Link
                      to="/report-lost"
                      className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                    >
                      + Lost Item
                    </Link>
                    <Link
                      to="/report-found"
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      + Found Item
                    </Link>
                  </div>
                </div>
                {renderItemList(myItems.slice(0, 4), 'lost')}
              </div>
            </div>
          )}

          {activeTab === 'lost' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  My Lost Items ({lostItems.length})
                </h2>
                <Link
                  to="/report-lost"
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
                >
                  + Report Lost Item
                </Link>
              </div>
              {renderItemList(lostItems, 'lost')}
            </div>
          )}

          {activeTab === 'found' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  My Found Items ({foundItems.length})
                </h2>
                <Link
                  to="/report-found"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                >
                  + Report Found Item
                </Link>
              </div>
              {renderItemList(foundItems, 'found')}
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
              {/* Conversations List */}
              <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-slate-900">Conversations</h2>
                    <p className="text-xs text-slate-500">Private in-app chat history</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewMessage((open) => !open);
                      setSelectedPerson(null);
                      setPersonQuery('');
                      setNewMessageError('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    New message
                  </button>
                </div>

                {showNewMessage && (
                  <form onSubmit={handleStartConversation} className="p-4 border-b border-slate-100 space-y-3">
                    {selectedPerson ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-indigo-50 px-3 py-2">
                        <span className="text-sm font-semibold text-indigo-900">
                          Message {selectedPerson.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedPerson(null)}
                          className="text-xs font-semibold text-indigo-700 hover:underline"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <>
                        <input
                          type="search"
                          value={personQuery}
                          onChange={(e) => setPersonQuery(e.target.value)}
                          placeholder="Find someone by name"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        {peopleLoading && <p className="text-xs text-slate-500">Searching...</p>}
                        {personQuery.trim().length >= 2 && !peopleLoading && people.length === 0 && !newMessageError && (
                          <p className="text-xs text-slate-500">No people found. Try another name.</p>
                        )}
                        {people.length > 0 && (
                          <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                            {people.map((person) => (
                              <button
                                key={person._id}
                                type="button"
                                onClick={() => setSelectedPerson(person)}
                                className="w-full px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                              >
                                {person.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                    {selectedPerson && (
                      <>
                        <textarea
                          rows={3}
                          required
                          maxLength={2000}
                          value={newMessageText}
                          onChange={(e) => setNewMessageText(e.target.value)}
                          placeholder="Write your message..."
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                          type="submit"
                          disabled={sendingNewMessage || !newMessageText.trim()}
                          className="w-full rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                        >
                          {sendingNewMessage ? 'Sending...' : 'Send message'}
                        </button>
                      </>
                    )}
                    {newMessageError && (
                      <p className="text-xs font-medium text-rose-700">{newMessageError}</p>
                    )}
                  </form>
                )}

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {conversations.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No messages yet. Start a direct chat or contact a report owner.
                    </div>
                  ) : (
                    conversations.map((convo) => {
                      const other = convo.participants?.find((p) => p._id.toString() !== user._id.toString()) || {};
                      const active = convo._id === selectedConvoId;
                      return (
                        <button
                          key={convo._id}
                          type="button"
                          onClick={() => setSelectedConvoId(convo._id)}
                          className={`w-full p-4 text-left flex items-start gap-3 transition-colors ${
                            active ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                          }`}
                        >
                          <img
                            src={
                              resolveImageUrl(other.profileImage) ||
                              `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(other.name || 'U')}`
                            }
                            alt={other.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 bg-indigo-100"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-sm text-slate-900 truncate">
                                {other.name || 'User'}
                              </p>
                              {convo.unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                  {convo.unreadCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-indigo-600 truncate">
                              {convo.itemId?.itemName || 'Direct message'}
                            </p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {convo.lastMessage}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Active Thread */}
              <div className="md:col-span-7 flex flex-col bg-slate-50/50">
                {activeConvo ? (
                  <>
                    <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          {activeConvo.participants?.find((p) => p._id.toString() !== user._id.toString())?.name || 'Chat'}
                        </p>
                        {activeConvo.itemId ? (
                          <Link
                            to={`/items/${activeConvo.itemId._id}`}
                            className="text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Report: {activeConvo.itemId.itemName}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-500">Private direct conversation</span>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-400">
                        Gmail Hidden
                      </span>
                    </div>

                    <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[390px]">
                      {messages.map((m) => {
                        const mine = m.senderId?._id === user._id || m.senderId === user._id;
                        return (
                          <div
                            key={m._id}
                            className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                                mine
                                  ? 'bg-indigo-600 text-white rounded-br-sm'
                                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{m.content}</p>
                              <p
                                className={`text-[10px] mt-1 ${
                                  mine ? 'text-indigo-200' : 'text-slate-400'
                                }`}
                              >
                                {new Date(m.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={handleSendReply}
                      className="p-3 bg-white border-t border-slate-200 flex gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingReply || !replyText.trim()}
                        className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        Send
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-slate-500">
                    Select a conversation on the left to view messages.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    Notifications
                  </h2>
                  <p className="text-xs text-slate-500">Updates on messages and item reunions</p>
                </div>
                {notifications.some((n) => !n.read) && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <CheckCheck className="w-4 h-4 text-indigo-600" />
                    Mark All Read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="text-center py-12 text-sm text-slate-500">No notifications yet.</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                        n.read
                          ? 'bg-white border-slate-200'
                          : 'bg-indigo-50/60 border-indigo-200'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900">{n.title}</p>
                        <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                          <span>{new Date(n.createdAt).toLocaleString()}</span>
                          {n.link && (
                            <Link to={n.link} className="font-semibold text-indigo-600 hover:underline">
                              Open &rarr;
                            </Link>
                          )}
                        </div>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkNotificationRead(n._id)}
                          className="p-2 rounded-xl text-indigo-600 hover:bg-indigo-100 shrink-0"
                          title="Mark as read"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5"
              >
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  Account Settings
                </h2>

                {settingsMsg.text && (
                  <div
                    className={`p-3.5 rounded-xl text-sm ${
                      settingsMsg.type === 'success'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border border-rose-200 text-rose-700'
                    }`}
                  >
                    {settingsMsg.text}
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <img
                    src={
                      avatarPreview ||
                      resolveImageUrl(user?.profileImage) ||
                      `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user?.name || 'U')}`
                    }
                    alt="Avatar"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
                  />
                  <label className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    Change Profile Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setAvatarFile(f);
                          setAvatarPreview(URL.createObjectURL(f));
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address (Private)
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Short Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Neighborhood, campus, or preferred meetup notes..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Default Contact Preference
                  </label>
                  <select
                    value={defaultContactPreference}
                    onChange={(e) => setDefaultContactPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="In-App Messaging">In-App Messaging</option>
                    <option value="In-App Messaging (Urgent Alerts)">
                      In-App Messaging (Urgent Alerts)
                    </option>
                    <option value="Verified Handover Only">Verified Handover Only</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
                >
                  {savingSettings ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Security &amp; Password
                </h3>
                {passwordMsg.text && (
                  <div
                    className={`p-3.5 rounded-xl text-sm ${
                      passwordMsg.type === 'success'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border border-rose-200 text-rose-700'
                    }`}
                  >
                    {passwordMsg.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password (if set)"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
