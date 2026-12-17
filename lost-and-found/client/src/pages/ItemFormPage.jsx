import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  FileText,
  ImagePlus,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import api, { resolveImageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';

const FALLBACK_CATEGORIES = [
  'Mobile Phones',
  'Laptops',
  'Wallets',
  'Bags',
  'Documents',
  'Keys',
  'Watches',
  'Jewellery',
  'Clothing',
  'Other',
];

const CONTACT_PREFERENCES = [
  'In-App Messaging',
  'In-App Messaging (Urgent Alerts)',
  'Verified Handover Only',
];

export default function ItemFormPage({ mode = 'lost' }) {
  const { id } = useParams();
  const isEdit = mode === 'edit' && Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [itemType, setItemType] = useState(mode === 'found' ? 'found' : 'lost');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Mobile Phones');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState('Unknown');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [contactPreference, setContactPreference] = useState(
    user?.defaultContactPreference || 'In-App Messaging'
  );
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/items/categories')
      .then((res) => {
        const list = res.data.categories || [];
        setCategories(list);
        if (!isEdit && list.length > 0) {
          setCategory(list[0].name);
        }
      })
      .catch(() => {});
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) {
      setItemType(mode === 'found' ? 'found' : 'lost');
      return;
    }

    let active = true;
    setLoading(true);
    api
      .get(`/items/${id}`)
      .then((res) => {
        if (!active) return;
        const item = res.data.item;
        setItemType(item.type);
        setItemName(item.itemName || '');
        setCategory(item.category || 'Other');
        setDescription(item.description || '');
        setCondition(item.condition || 'Unknown');
        setDate(item.date ? new Date(item.date).toISOString().split('T')[0] : '');
        setLocation(item.location || '');
        setAdditionalDetails(item.additionalDetails || '');
        setContactPreference(item.contactPreference || 'In-App Messaging');
        setImagePreview(resolveImageUrl(item.imageUrl));
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load item for editing.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, mode]);

  const handleFileChange = (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5MB or smaller.');
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      if (!isEdit) formData.append('type', itemType);
      formData.append('itemName', itemName.trim());
      formData.append('category', category);
      formData.append('description', description.trim());
      formData.append('condition', condition);
      formData.append('date', date);
      formData.append('location', location.trim());
      formData.append('additionalDetails', additionalDetails.trim());
      formData.append('contactPreference', contactPreference);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = isEdit
        ? await api.put(`/items/${id}`, formData)
        : await api.post('/items', formData);

      navigate(`/items/${res.data.item._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save item. Please verify all fields.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLost = itemType === 'lost';
  const categoryOptions =
    categories.length > 0 ? categories.map((c) => c.name) : FALLBACK_CATEGORIES;

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="h-96 rounded-3xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
            isLost ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isEdit ? 'Edit Listing' : isLost ? 'Report Lost Item' : 'Report Found Item'}
        </span>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-3">
          {isEdit
            ? 'Update Item Details'
            : isLost
              ? 'Report a Lost Belonging'
              : 'Report a Found Belonging'}
        </h1>
        <p className="text-slate-300 mt-2 text-sm sm:text-base">
          {isLost
            ? 'Provide accurate details and a photo so finders can recognize and message you securely.'
            : 'Thank you for helping! Share where and when you found this item so the rightful owner can verify it.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6"
      >
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {isLost ? 'Item Name *' : 'Found Item Name *'}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder={isLost ? 'e.g. Black Leather Wallet' : 'e.g. Silver iPhone 15'}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              Item Category *
            </label>
            <div className="relative">
              <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              >
                {categoryOptions.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Description *
          </label>
          <textarea
            required
            minLength={10}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isLost
                ? 'Describe brand, color, condition, and what happened when it went missing...'
                : 'Describe the general appearance and condition of the item you found...'
            }
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            {isLost ? 'Condition When Last Seen' : 'Current Item Condition'}
          </label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          >
            <option value="New / Like New">New / Like New</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Damaged">Damaged</option>
            <option value="Unknown">Unknown</option>
          </select>
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Upload Item Image (Cloudinary)
          </label>
          {imagePreview ? (
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
              <img
                src={imagePreview}
                alt="Item preview"
                className="w-full max-h-72 object-contain mx-auto"
              />
              <button
                type="button"
                onClick={() => {
                  setImageFile(null);
                  setImagePreview('');
                }}
                className="absolute top-3 right-3 p-2 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 transition-colors"
                title="Remove selected image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files?.[0]);
              }}
              className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-8 cursor-pointer bg-slate-50/70 hover:bg-indigo-50/30 transition-colors text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3">
                <ImagePlus className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                Click to upload or drag &amp; drop a photo
              </p>
              <p className="text-xs text-slate-500 mt-1">PNG, JPG, WebP or GIF up to 5MB</p>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {isLost ? 'Date Lost *' : 'Date Found *'}
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                required
                max={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {isLost ? 'Location Lost *' : 'Location Found *'}
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Central Metro Station, Gate B"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Additional Identifying Details
          </label>
          <div className="relative">
            <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <textarea
              rows={3}
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              placeholder={
                isLost
                  ? 'Stickers, engravings, lock-screen photo, or serial markers...'
                  : 'Mention verification clues (avoid publishing sensitive ID numbers publicly)...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            Contact Preference
          </label>
          <div className="relative">
            <ShieldCheck className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={contactPreference}
              onChange={(e) => setContactPreference(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            >
              {CONTACT_PREFERENCES.map((pref) => (
                <option key={pref} value={pref}>
                  {pref}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Your private Gmail address is never publicly displayed on listings.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="sm:w-40 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`flex-1 py-3 px-6 rounded-xl text-white font-bold text-sm shadow-md transition-colors disabled:opacity-60 ${
              isLost
                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
            }`}
          >
            {submitting
              ? 'Saving...'
              : isEdit
                ? 'Save Changes'
                : isLost
                  ? 'Submit Lost Item Report'
                  : 'Submit Found Item Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
