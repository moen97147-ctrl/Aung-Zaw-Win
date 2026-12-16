import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AvailabilityStatus, Category, Product } from '../../types/models';
import {
  deleteCollectionDoc,
  publishMissingStarterProducts,
  saveCategory,
  saveProduct,
  uploadStorageFile,
} from '../../services/api';
import { formatCompactMMK, slugify } from '../../lib/format';
import { ResilientImage } from '../../components/ResilientImage';
import { MultiMediaField, SingleMediaField } from './AdminMediaPicker';
import { ASSETS, SEED_PRODUCTS } from '../../data/seedData';

interface AdminProductsModuleProps {
  products: Product[];
  categories: Category[];
  onReload: () => Promise<void>;
}

const AVAILABILITY_OPTIONS: { value: AvailabilityStatus; label: string }[] = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'pre_order', label: 'Pre-Order' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

function emptyProduct(defaultCategoryId: string): Omit<Product, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    slug: '',
    name: { en: '', my: '' },
    brand: 'XING TAI Solar',
    model: '',
    categoryId: defaultCategoryId || 'all-in-one-solar',
    description: { en: '', my: '' },
    price: 0,
    originalPrice: undefined,
    currency: 'MMK',
    specifications: {
      powerKW: 0,
      batteryType: 'LiFePO4',
      voltage: '51.2V',
      capacityAh: 0,
      energyKWh: 0,
      mpptRange: '',
      efficiency: '',
      phase: 'Single Phase',
      dimensions: '',
      weightKg: undefined,
    },
    warranty: { en: '2 Years Standard Warranty', my: '၂ နှစ် စံအာမခံ' },
    images: [],
    datasheetUrl: '',
    featured: false,
    bestSeller: false,
    published: true,
    installationAvailable: true,
    availability: 'in_stock',
    sortOrder: 10,
  };
}

function emptyCategory(): Omit<Category, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    slug: '',
    name: { en: '', my: '' },
    description: { en: '', my: '' },
    image: ASSETS.allInOne10kw,
    sortOrder: 10,
    published: true,
  };
}

export function AdminProductsModule({ products, categories, onReload }: AdminProductsModuleProps) {
  const [subTab, setSubTab] = useState<'products' | 'categories'>('products');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editingProduct, setEditingProduct] = useState<{
    data: Omit<Product, 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);
  const [editingCategory, setEditingCategory] = useState<{
    data: Omit<Category, 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncingMissing, setSyncingMissing] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const retiredStarterProducts = useMemo(() => {
    const retired = new Set([
      '585w-ntype-bifacial-panel',
      'xt-battery-51v-200ah',
      'xt-battery-51v-600ah',
    ]);
    return products.filter((p) => retired.has(p.id));
  }, [products]);

  const missingStarterProducts = useMemo(() => {
    const existingIds = new Set(products.map((p) => p.id));
    return SEED_PRODUCTS.filter((sp) => !existingIds.has(sp.id));
  }, [products]);

  const pendingCatalogSyncCount = missingStarterProducts.length + retiredStarterProducts.length;

  const categoryMap = useMemo(() => {
    const m = new Map<string, Category>();
    categories.forEach((c) => m.set(c.id, c));
    return m;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.en.toLowerCase().includes(q) ||
        p.name.my.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter]);

  const flash = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handlePublishMissing = async () => {
    if (pendingCatalogSyncCount === 0) return;
    setSyncingMissing(true);
    setFeedback(null);
    try {
      const existingIds = new Set(products.map((p) => p.id));
      const added = await publishMissingStarterProducts(existingIds);
      await onReload();
      flash(
        'ok',
        added > 0
          ? `Synced ${added} catalog update${added === 1 ? '' : 's'} to MySQL Database without modifying your custom items or prices.`
          : 'All starter products are already synced in MySQL Database.'
      );
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Unable to publish new starter products.');
    } finally {
      setSyncingMissing(false);
    }
  };

  const handleSaveProduct = async () => {
    if (!editingProduct) return;
    const d = editingProduct.data;
    if (!d.name.en.trim() || !d.model.trim()) {
      flash('err', 'English product name and model number are required.');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const slug = slugify(d.slug || d.name.en, 120);
      await saveProduct(
        {
          ...d,
          id: editingProduct.isNew ? slug : d.id,
          slug,
          name: { en: d.name.en.trim(), my: d.name.my.trim() || d.name.en.trim() },
          description: {
            en: d.description.en.trim(),
            my: d.description.my.trim() || d.description.en.trim(),
          },
        },
        editingProduct.isNew
      );
      await onReload();
      setEditingProduct(null);
      flash('ok', editingProduct.isNew ? 'Product created successfully.' : 'Product updated successfully.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (p: Product, field: 'published' | 'featured') => {
    setSaving(true);
    setFeedback(null);
    try {
      const { createdAt: _c, updatedAt: _u, ...rest } = p;
      await saveProduct({ ...rest, [field]: !p[field] }, false);
      await onReload();
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await deleteCollectionDoc('products', id);
      setConfirmDeleteId(null);
      await onReload();
      flash('ok', 'Product deleted.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to delete product.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!editingCategory) return;
    const d = editingCategory.data;
    if (!d.name.en.trim()) {
      flash('err', 'English category name is required.');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const slug = slugify(d.slug || d.name.en, 60);
      await saveCategory(
        {
          ...d,
          id: editingCategory.isNew ? slug : d.id,
          slug,
          name: { en: d.name.en.trim(), my: d.name.my.trim() || d.name.en.trim() },
          description: {
            en: d.description.en.trim(),
            my: d.description.my.trim() || d.description.en.trim(),
          },
        },
        editingCategory.isNew
      );
      await onReload();
      setEditingCategory(null);
      flash('ok', editingCategory.isNew ? 'Category created.' : 'Category updated.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await deleteCollectionDoc('categories', id);
      setConfirmDeleteId(null);
      await onReload();
      flash('ok', 'Category deleted.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to delete category.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDatasheet = async (file: File) => {
    if (!editingProduct) return;
    setUploadingPdf(true);
    setFeedback(null);
    try {
      const res = await uploadStorageFile(file, 'downloads');
      setEditingProduct({
        ...editingProduct,
        data: { ...editingProduct.data, datasheetUrl: res.url },
      });
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Datasheet PDF upload failed.');
    } finally {
      setUploadingPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => {
              setSubTab('products');
              setConfirmDeleteId(null);
            }}
            className={`pb-2 -mb-[17px] text-sm font-semibold border-b-2 transition ${
              subTab === 'products'
                ? 'border-[#2391FF] text-[#102D50]'
                : 'border-transparent text-[#64748B] hover:text-[#102D50]'
            }`}
          >
            Products <span className="ml-1 font-mono tabular-nums text-xs">({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('categories');
              setConfirmDeleteId(null);
            }}
            className={`pb-2 -mb-[17px] text-sm font-semibold border-b-2 transition ${
              subTab === 'categories'
                ? 'border-[#2391FF] text-[#102D50]'
                : 'border-transparent text-[#64748B] hover:text-[#102D50]'
            }`}
          >
            Categories <span className="ml-1 font-mono tabular-nums text-xs">({categories.length})</span>
          </button>
        </div>

        {subTab === 'products' ? (
          <button
            type="button"
            onClick={() =>
              setEditingProduct({
                data: emptyProduct(categories[0]?.id || 'all-in-one-solar'),
                isNew: true,
              })
            }
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#197DE2]"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setEditingCategory({ data: emptyCategory(), isNew: true })}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#197DE2]"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-md border px-4 py-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss message">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {subTab === 'products' ? (
        <div className="space-y-4">
          {pendingCatalogSyncCount > 0 && (
            <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded border border-[#BFDBFE] bg-white overflow-hidden shrink-0">
                  <ResilientImage
                    src={
                      missingStarterProducts[0]?.images[0] ||
                      retiredStarterProducts[0]?.images[0]
                    }
                    alt={
                      missingStarterProducts[0]?.name.en ||
                      retiredStarterProducts[0]?.name.en ||
                      'Catalog Sync'
                    }
                    fit="contain"
                    containerClassName="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#102D50]">
                    {pendingCatalogSyncCount} Catalog Update
                    {pendingCatalogSyncCount === 1 ? '' : 's'} Ready to Sync
                  </div>
                  <div className="text-xs text-[#334155] truncate">
                    {[
                      ...missingStarterProducts.map((p) => p.name.en),
                      ...retiredStarterProducts.map((p) => `Retire ${p.name.en}`),
                    ].join(', ')}{' '}
                    — updates starter entries without overwriting your edits.
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={syncingMissing}
                onClick={() => void handlePublishMissing()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60 shrink-0"
              >
                {syncingMissing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                Sync Catalog
              </button>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name, Myanmar name, or model..."
                className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name.en}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#475569]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Public Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-center">Featured</th>
                  <th className="px-4 py-3 text-center">Published</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#64748B]">
                      No products found in MySQL Database. Use &ldquo;Add Product&rdquo; or run &ldquo;Publish Starter
                      Catalog&rdquo; from the Overview tab.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded border border-[#E2E8F0] overflow-hidden shrink-0">
                            <ResilientImage
                              src={p.images[0]}
                              alt={p.name.en}
                              fit="contain"
                              containerClassName="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#102D50] truncate max-w-[240px]">{p.name.en}</div>
                            <div className="text-xs text-[#64748B] font-mono">
                              {p.model} · #{p.sortOrder}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        {categoryMap.get(p.categoryId)?.name.en || p.categoryId}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#102D50]">
                        {formatCompactMMK(p.price)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569] capitalize">
                        {p.availability.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleQuickToggle(p, 'featured')}
                          title="Toggle featured"
                          className={`p-1.5 rounded hover:bg-[#E2E8F0]/60 ${
                            p.featured ? 'text-amber-500' : 'text-[#CBD5E1]'
                          }`}
                        >
                          <Star className="w-4 h-4" fill={p.featured ? 'currentColor' : 'none'} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleQuickToggle(p, 'published')}
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
                            p.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {p.published ? 'Live' : 'Hidden'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDeleteProduct(p.id)}
                              className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#CBD5E1] px-2 py-1 text-xs text-[#475569]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const { createdAt: _c, updatedAt: _u, ...rest } = p;
                                setEditingProduct({ data: structuredClone(rest), isNew: false });
                              }}
                              className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                              aria-label={`Edit ${p.name.en}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              className="p-1.5 rounded text-red-600 hover:bg-red-50"
                              aria-label={`Delete ${p.name.en}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3 text-center">Order</th>
                <th className="px-4 py-3 text-center">Products</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    No categories yet.
                  </td>
                </tr>
              ) : (
                categories.map((c) => {
                  const count = products.filter((p) => p.categoryId === c.id).length;
                  return (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded border border-[#E2E8F0] overflow-hidden shrink-0">
                            <ResilientImage src={c.image} alt={c.name.en} fit="contain" containerClassName="w-full h-full" />
                          </div>
                          <div>
                            <div className="font-semibold text-[#102D50]">{c.name.en}</div>
                            <div className="text-xs text-[#64748B]">{c.name.my}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#475569]">{c.slug}</td>
                      <td className="px-4 py-3 text-center font-mono tabular-nums text-xs">{c.sortOrder}</td>
                      <td className="px-4 py-3 text-center font-mono tabular-nums text-xs">{count}</td>
                      <td className="px-4 py-3 text-center text-xs">
                        <span
                          className={`rounded px-2 py-0.5 font-medium ${
                            c.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.published ? 'Published' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {confirmDeleteId === `cat:${c.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDeleteCategory(c.id)}
                              className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#CBD5E1] px-2 py-1 text-xs text-[#475569]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const { createdAt: _c, updatedAt: _u, ...rest } = c;
                                setEditingCategory({ data: structuredClone(rest), isNew: false });
                              }}
                              className="p-1.5 rounded text-[#102D50] hover:bg-[#E2E8F0]/70"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(`cat:${c.id}`)}
                              className="p-1.5 rounded text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Editor Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#0B203A]/50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-4xl max-h-[92vh] rounded-lg bg-white border border-[#E2E8F0] shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">
                {editingProduct.isNew ? 'Add New Product' : `Edit Product: ${editingProduct.data.name.en}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 text-[#64748B] hover:text-[#102D50] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Product Name (English) *
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.name.en}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          name: { ...editingProduct.data.name, en: val },
                          slug: editingProduct.isNew ? slugify(val, 120) : editingProduct.data.slug,
                        },
                      });
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Product Name (Myanmar)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.name.my}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          name: { ...editingProduct.data.name, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Model Number *
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.model}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, model: e.target.value },
                      })
                    }
                    placeholder="e.g., XT-KING-10KW"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.slug}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, slug: e.target.value },
                      })
                    }
                    placeholder="10kw-all-in-one"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Category
                  </label>
                  <select
                    value={editingProduct.data.categoryId}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, categoryId: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.brand ?? 'XING TAI Solar'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, brand: e.target.value },
                      })
                    }
                    placeholder="XING TAI Solar"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Public Price (MMK) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={editingProduct.data.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, price: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                  <span className="text-[11px] text-[#64748B] font-mono">
                    Preview: {formatCompactMMK(editingProduct.data.price)}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Original Price (MMK, Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={editingProduct.data.originalPrice ?? ''}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          originalPrice: val === '' ? undefined : Number(val) || 0,
                        },
                      });
                    }}
                    placeholder="Leave blank if not discounted"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Availability
                  </label>
                  <select
                    value={editingProduct.data.availability}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          availability: e.target.value as AvailabilityStatus,
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={editingProduct.data.sortOrder}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, sortOrder: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-6 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm">
                <label className="inline-flex items-center gap-2 font-medium text-[#102D50] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.data.published}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, published: e.target.checked },
                      })
                    }
                  />
                  Published (Publicly visible)
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-[#102D50] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.data.featured}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, featured: e.target.checked },
                      })
                    }
                  />
                  Featured Product
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-[#102D50] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.data.bestSeller}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, bestSeller: e.target.checked },
                      })
                    }
                  />
                  Best Seller
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-[#102D50] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.data.installationAvailable ?? true}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: { ...editingProduct.data, installationAvailable: e.target.checked },
                      })
                    }
                  />
                  Installation Available
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Description (English)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProduct.data.description.en}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          description: { ...editingProduct.data.description, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Description (Myanmar)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProduct.data.description.my}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          description: { ...editingProduct.data.description, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50] focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Warranty (English)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.warranty.en}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          warranty: { ...editingProduct.data.warranty, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Warranty (Myanmar)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.data.warranty.my}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        data: {
                          ...editingProduct.data,
                          warranty: { ...editingProduct.data.warranty, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#102D50]"
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#102D50]">
                  Technical Specifications
                </h3>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Power (kW)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingProduct.data.specifications.powerKW}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              powerKW: Number(e.target.value) || 0,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Battery Type</label>
                    <input
                      type="text"
                      value={editingProduct.data.specifications.batteryType}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              batteryType: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Voltage</label>
                    <input
                      type="text"
                      value={editingProduct.data.specifications.voltage}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              voltage: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Capacity (Ah)</label>
                    <input
                      type="number"
                      step="1"
                      value={editingProduct.data.specifications.capacityAh}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              capacityAh: Number(e.target.value) || 0,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Energy (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingProduct.data.specifications.energyKWh}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              energyKWh: Number(e.target.value) || 0,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">MPPT Range</label>
                    <input
                      type="text"
                      value={editingProduct.data.specifications.mpptRange || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              mpptRange: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Efficiency</label>
                    <input
                      type="text"
                      value={editingProduct.data.specifications.efficiency || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              efficiency: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Phase</label>
                    <input
                      type="text"
                      value={editingProduct.data.specifications.phase || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              phase: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Dimensions</label>
                    <input
                      type="text"
                      value={editingProduct.data.specifications.dimensions || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              dimensions: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#475569] mb-1">Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editingProduct.data.specifications.weightKg ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            specifications: {
                              ...editingProduct.data.specifications,
                              weightKg: e.target.value === '' ? undefined : Number(e.target.value),
                            },
                          },
                        })
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-5">
                <MultiMediaField
                  label="Product Images"
                  values={editingProduct.data.images}
                  onChange={(urls) =>
                    setEditingProduct({
                      ...editingProduct,
                      data: { ...editingProduct.data, images: urls },
                    })
                  }
                  folder="products"
                  maxImages={8}
                  fit="contain"
                />
              </div>

              <div className="border-t border-[#E2E8F0] pt-5 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80">
                  Datasheet PDF URL (Optional)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <FileText className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={editingProduct.data.datasheetUrl}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: { ...editingProduct.data, datasheetUrl: e.target.value },
                        })
                      }
                      placeholder="https://... (PDF up to 15 MB)"
                      className="w-full rounded-md border border-[#CBD5E1] pl-9 pr-3 py-2 text-xs text-[#102D50]"
                    />
                  </div>
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadDatasheet(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingPdf}
                    onClick={() => pdfInputRef.current?.click()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#102D50] hover:bg-[#F5F7FA]"
                  >
                    {uploadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    Upload PDF
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-full sm:w-auto rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#102D50] hover:bg-[#F5F7FA]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveProduct()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Editor Modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-[#0B203A]/50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-lg bg-white border border-[#E2E8F0] shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#102D50] truncate">
                {editingCategory.isNew ? 'Add Category' : `Edit Category: ${editingCategory.data.name.en}`}
              </h2>
              <button type="button" onClick={() => setEditingCategory(null)} className="p-1 shrink-0">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Name (English) *
                  </label>
                  <input
                    type="text"
                    value={editingCategory.data.name.en}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingCategory({
                        ...editingCategory,
                        data: {
                          ...editingCategory.data,
                          name: { ...editingCategory.data.name, en: val },
                          slug: editingCategory.isNew ? slugify(val, 60) : editingCategory.data.slug,
                        },
                      });
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Name (Myanmar)
                  </label>
                  <input
                    type="text"
                    value={editingCategory.data.name.my}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        data: {
                          ...editingCategory.data,
                          name: { ...editingCategory.data.name, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Slug
                  </label>
                  <input
                    type="text"
                    value={editingCategory.data.slug}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        data: { ...editingCategory.data, slug: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={editingCategory.data.sortOrder}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        data: { ...editingCategory.data, sortOrder: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Description (English)
                  </label>
                  <textarea
                    rows={3}
                    value={editingCategory.data.description.en}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        data: {
                          ...editingCategory.data,
                          description: { ...editingCategory.data.description, en: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#102D50]/80 mb-1">
                    Description (Myanmar)
                  </label>
                  <textarea
                    rows={3}
                    value={editingCategory.data.description.my}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        data: {
                          ...editingCategory.data,
                          description: { ...editingCategory.data.description, my: e.target.value },
                        },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <SingleMediaField
                label="Category Image"
                value={editingCategory.data.image}
                onChange={(url) =>
                  setEditingCategory({
                    ...editingCategory,
                    data: { ...editingCategory.data, image: url },
                  })
                }
                folder="products"
                fit="contain"
              />
              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#102D50]">
                <input
                  type="checkbox"
                  checked={editingCategory.data.published}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      data: { ...editingCategory.data, published: e.target.checked },
                    })
                  }
                />
                Published
              </label>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="w-full sm:w-auto rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#102D50]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveCategory()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#2391FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#197DE2] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
