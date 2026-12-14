import { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Plus, Trash2, Upload, X, Check } from 'lucide-react';
import { MEDIA_LIBRARY } from '../../data/seedData';
import { uploadStorageFile } from '../../services/api';
import { ResilientImage } from '../../components/ResilientImage';
import { isSafeUrlOrPath } from '../../lib/format';

type ImageFolder = 'products' | 'projects' | 'banners' | 'articles' | 'services' | 'branding' | 'popups';

interface SingleMediaFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: ImageFolder;
  fit?: 'cover' | 'contain';
  hint?: string;
}

export function SingleMediaField({
  label,
  value,
  onChange,
  folder,
  fit = 'cover',
  hint,
}: SingleMediaFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [libraryOpen, setLibraryOpen] = useState(false);

  const handleUpload = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      const res = await uploadStorageFile(file, folder);
      onChange(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Verify PHP upload folder permissions on z.com.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
          {label}
        </label>
        {hint && <span className="text-[11px] text-[#64748B]">{hint}</span>}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-28 h-20 rounded-md border border-[#E2E8F0] overflow-hidden shrink-0 bg-[#F5F7FA]">
          <ResilientImage
            src={value}
            alt={label}
            fit={fit}
            containerClassName="w-full h-full"
            fallbackLabel="No image"
          />
        </div>

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/assets/aistudio/... or https://..."
            className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA] disabled:opacity-50"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => setLibraryOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2391FF]/40 bg-[#2391FF]/5 px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#2391FF]/10"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#2391FF]" />
              {libraryOpen ? 'Close Library' : 'Pick from Media Library'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      </div>

      {libraryOpen && (
        <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#102D50]">XING TAI Media Library</span>
            <button
              type="button"
              onClick={() => setLibraryOpen(false)}
              className="p-1 text-[#64748B] hover:text-[#102D50]"
              aria-label="Close media library"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
            {MEDIA_LIBRARY.map((item) => {
              const selected = value === item.url;
              return (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => {
                    onChange(item.url);
                    setLibraryOpen(false);
                  }}
                  className={`group relative rounded border text-left overflow-hidden transition ${
                    selected ? 'border-[#2391FF] ring-2 ring-[#2391FF]/30' : 'border-[#E2E8F0] hover:border-[#2391FF]/60'
                  }`}
                >
                  <div className="aspect-[4/3] w-full">
                    <ResilientImage
                      src={item.url}
                      alt={item.label}
                      fit="contain"
                      containerClassName="w-full h-full"
                    />
                  </div>
                  <div className="bg-white px-1.5 py-1 text-[10px] font-medium text-[#102D50] truncate">
                    {item.label}
                  </div>
                  {selected && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded bg-[#2391FF] text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface MultiMediaFieldProps {
  label: string;
  values: string[];
  onChange: (urls: string[]) => void;
  folder: ImageFolder;
  maxImages?: number;
  fit?: 'cover' | 'contain';
}

export function MultiMediaField({
  label,
  values,
  onChange,
  folder,
  maxImages = 8,
  fit = 'contain',
}: MultiMediaFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [libraryOpen, setLibraryOpen] = useState(false);

  const addUrl = (url: string) => {
    const clean = url.trim();
    if (!clean) return;
    if (!isSafeUrlOrPath(clean)) {
      setError('URL must start with / or https://');
      return;
    }
    if (values.includes(clean)) return;
    if (values.length >= maxImages) {
      setError(`Maximum ${maxImages} images allowed.`);
      return;
    }
    setError('');
    onChange([...values, clean]);
  };

  const handleUpload = async (file: File) => {
    if (values.length >= maxImages) {
      setError(`Maximum ${maxImages} images allowed.`);
      return;
    }
    setError('');
    setUploading(true);
    try {
      const res = await uploadStorageFile(file, folder);
      onChange([...values, res.url]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const moveToPrimary = (idx: number) => {
    if (idx === 0) return;
    const next = [...values];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next);
  };

  const removeAt = (idx: number) => {
    onChange(values.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
          {label}
        </label>
        <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
          {values.length} / {maxImages}
        </span>
      </div>

      {values.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {values.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="rounded-md border border-[#E2E8F0] bg-white overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full">
                <ResilientImage src={url} alt={`${label} ${idx + 1}`} fit={fit} containerClassName="w-full h-full" />
                {idx === 0 && (
                  <span className="absolute top-1 left-1 rounded bg-[#102D50] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Primary
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-[#E2E8F0] px-2 py-1 text-[11px]">
                {idx > 0 ? (
                  <button
                    type="button"
                    onClick={() => moveToPrimary(idx)}
                    className="text-[#2391FF] hover:underline font-medium"
                  >
                    Set main
                  </button>
                ) : (
                  <span className="text-[#64748B]">Main</span>
                )}
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  className="text-red-600 hover:text-red-700"
                  aria-label="Remove image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Add image path (/assets/...) or https:// URL"
          className="flex-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#102D50] focus:border-[#2391FF] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            addUrl(urlInput);
            setUrlInput('');
          }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 sm:py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA]"
        >
          <Plus className="w-3.5 h-3.5" />
          Add URL
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleUpload(f);
          }}
        />
        <button
          type="button"
          disabled={uploading || values.length >= maxImages}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA] disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          Upload File (max 5 MB)
        </button>
        <button
          type="button"
          onClick={() => setLibraryOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2391FF]/40 bg-[#2391FF]/5 px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#102D50] hover:bg-[#2391FF]/10"
        >
          <ImageIcon className="w-3.5 h-3.5 text-[#2391FF]" />
          {libraryOpen ? 'Hide Library' : 'Pick from Media Library'}
        </button>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {libraryOpen && (
        <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5 gap-2 max-h-56 overflow-y-auto">
          {MEDIA_LIBRARY.map((item) => {
            const selected = values.includes(item.url);
            return (
              <button
                key={item.url}
                type="button"
                onClick={() => {
                  if (selected) {
                    onChange(values.filter((v) => v !== item.url));
                  } else {
                    addUrl(item.url);
                  }
                }}
                className={`relative rounded border text-left overflow-hidden transition ${
                  selected ? 'border-[#2391FF] ring-2 ring-[#2391FF]/30' : 'border-[#E2E8F0] hover:border-[#2391FF]/60'
                }`}
              >
                <div className="aspect-[4/3] w-full">
                  <ResilientImage src={item.url} alt={item.label} fit="contain" containerClassName="w-full h-full" />
                </div>
                <div className="bg-white px-1.5 py-1 text-[10px] font-medium text-[#102D50] truncate">
                  {item.label}
                </div>
                {selected && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded bg-[#2391FF] text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
