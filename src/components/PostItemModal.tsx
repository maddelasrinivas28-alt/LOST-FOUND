import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import type { ItemCategory, ItemType, LostFoundItem, PortalStats } from '../types/portal';

interface PostItemModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (item: LostFoundItem, stats: PortalStats) => void;
}

const CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags & Wallets',
  'Keys & IDs',
  'Accessories',
  'Documents',
  'Other',
];

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function PostItemModal({ open, onClose, onCreated }: PostItemModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [type, setType] = useState<ItemType>('found');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [dateOccurred, setDateOccurred] = useState(today);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageFileName, setImageFileName] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setType('found');
    setTitle('');
    setCategory('Electronics');
    setDescription('');
    setLocation('');
    setDateOccurred(today);
    setContactName('');
    setContactEmail('');
    setImageDataUrl('');
    setImageFileName('');
    setError(null);
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('Image must be smaller than 4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageFileName(file.name);
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title,
          category,
          description,
          location,
          dateOccurred,
          contactName,
          contactEmail,
          imageDataUrl,
        }),
      });

      const payload = (await response.json()) as {
        item?: LostFoundItem;
        stats?: PortalStats;
        error?: string;
      };

      if (!response.ok || !payload.item || !payload.stats) {
        setError(payload.error || 'Could not post item. Please check all fields.');
        return;
      }

      onCreated(payload.item, payload.stats);
      resetForm();
      onClose();
    } catch {
      setError('Network error while submitting report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-item-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="post-item-title" className="text-lg font-semibold text-slate-900">
              Post Lost or Found Item
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Include clear identifying details and a photograph to speed up recovery.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="px-4 py-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              Report Type
            </span>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
              <button
                type="button"
                onClick={() => setType('found')}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  type === 'found'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Found Item
              </button>
              <button
                type="button"
                onClick={() => setType('lost')}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  type === 'lost'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lost Item
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="item-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Item Title
              </label>
              <input
                id="item-title"
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Silver Laptop Sleeve with Charger"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-date"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Date {type === 'found' ? 'Found' : 'Lost'}
              </label>
              <input
                id="item-date"
                type="date"
                required
                value={dateOccurred}
                onChange={(e) => setDateOccurred(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="item-location"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Location
              </label>
              <input
                id="item-location"
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Student Union Cafeteria, North Entrance"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="item-description"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Description & Identifying Marks
              </label>
              <textarea
                id="item-description"
                required
                minLength={10}
                maxLength={1000}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe color, brand, condition, and helpful context without revealing private ID numbers."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Item Photograph (JPEG, PNG, or WebP, max 4 MB)
              </label>
              {imageDataUrl ? (
                <div className="border border-slate-200 rounded-lg p-3 flex items-center gap-4 bg-slate-50">
                  <img
                    src={imageDataUrl}
                    alt="Uploaded item preview"
                    className="w-24 h-18 object-cover rounded-md border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {imageFileName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ready to upload to server storage
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImageDataUrl('');
                      setImageFileName('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 px-4 py-6 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/70 cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-slate-500" />
                  <span className="text-sm font-medium text-slate-700">
                    Choose an image file to upload
                  </span>
                  <span className="text-xs text-slate-500">
                    Photos help verified owners confirm matches faster
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Reporter Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Contact Email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={120}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@example.org"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {submitting ? 'Publishing...' : 'Publish Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
