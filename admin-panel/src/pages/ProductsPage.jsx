import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Edit2,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import {
  CATEGORY_SPEC_FIELDS,
  LOCAL_ASSETS_BY_CATEGORY,
  detectImageCategoryMismatch,
  formatINR,
  getCategoryFallback,
} from '../services/mockAdminData';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

function buildEmptySpecs(category) {
  const fields = CATEGORY_SPEC_FIELDS[category] || [];
  const specs = {};
  for (const field of fields) {
    specs[field] = '';
  }
  return specs;
}

function generateAutoSku(category) {
  const prefix =
    category === 'electronics' ? 'EL' : category === 'electrical' ? 'EC' : 'FU';
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  const rand = Math.floor(100 + Math.random() * 900);
  return `BM-${prefix}-${stamp}${rand}`;
}

const EMPTY_FORM = {
  name: '',
  brand: '',
  category: 'electronics',
  subcategory: 'LED TV',
  description: '',
  mrp: '',
  price: '',
  stock: '',
  sku: '',
  status: 'Active',
  isTrending: false,
  isBestSeller: false,
  isSpecialDeal: false,
  isRecommended: false,
  images: [],
  specs: buildEmptySpecs('electronics'),
};

const PAGE_SIZE = 7;

export default function ProductsPage() {
  const {
    isApiMode,
    products,
    categories,
    getCategoryFields,
    addProduct,
    updateProduct,
    deleteProduct,
    deleteProductImage,
    showToast,
  } = useAdmin();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [subFilter, setSubFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [dynamicFields, setDynamicFields] = useState([]);

  const filterCatObj = categories.find((c) => c.slug === catFilter);

  const filtered = useMemo(() => {
    let list = [...products];
    if (catFilter !== 'all') list = list.filter((p) => p.category === catFilter);
    if (subFilter !== 'all') list = list.filter((p) => p.subcategory === subFilter);
    if (statusFilter !== 'all') list = list.filter((p) => p.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.subcategory && p.subcategory.toLowerCase().includes(q))
      );
    }
    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'stock-asc') list.sort((a, b) => a.stock - b.stock);
    return list;
  }, [products, catFilter, subFilter, statusFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => {
    setEditingId(null);
    setUploadError('');
    setUploadSuccess('');
    setSaveError('');
    setPendingFiles([]);
    const defaultCat = catFilter !== 'all' ? catFilter : 'electronics';
    const catObj = categories.find((c) => c.slug === defaultCat);
    const prefix =
      defaultCat === 'electronics' ? 'EL' : defaultCat === 'electrical' ? 'EC' : 'FU';
    setForm({
      ...EMPTY_FORM,
      category: defaultCat,
      subcategory: catObj?.subcategories?.[0] || '',
      sku: `EM-${prefix}-${Math.floor(4000 + Math.random() * 5000)}`,
      images: [LOCAL_ASSETS_BY_CATEGORY[defaultCat]?.[0] || getCategoryFallback(defaultCat)],
      specs: buildEmptySpecs(defaultCat),
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      openAdd();
      setSearchParams({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const openEdit = (product) => {
    setEditingId(product.id);
    setUploadError('');
    setUploadSuccess('');
    setSaveError('');
    setPendingFiles([]);
    const baseSpecs = buildEmptySpecs(product.category, product.brand);
    setForm({
      name: product.name,
      brand: product.brand,
      category: product.category,
      subcategory: product.subcategory || '',
      description: product.description || '',
      mrp: String(product.mrp),
      price: String(product.price),
      stock: String(product.stock),
      sku: product.sku,
      status: product.status,
      images: product.images ? [...product.images] : [],
      specs: { ...baseSpecs, ...(product.specs || {}) },
    });
    setModalOpen(true);
  };

  const handleCategoryChangeInForm = (newCat) => {
    setForm((prev) => ({
      ...prev,
      category: newCat,
      subcategory: '',
      specs: buildEmptySpecs(newCat),
    }));
    setSaveError('');
  };

  const handleImageUpload = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    setUploadError('');
    setUploadSuccess('');

    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const maxBytes = 5 * 1024 * 1024;
    if (selected.length > 10) {
      setUploadError('You can upload a maximum of 10 images at a time.');
      return;
    }
    const invalid = selected.find((f) => !allowedTypes.has(f.type) || f.size > maxBytes);
    if (invalid) {
      setUploadError(`Invalid file "${invalid.name}". Only JPEG, PNG, WEBP, or GIF up to 5MB are allowed.`);
      return;
    }

    setUploadLoading(true);
    try {
      const readFile = (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Read failed')));
          reader.onerror = () => reject(new Error(`Failed to preview "${file.name}"`));
          reader.readAsDataURL(file);
        });
      const previews = await Promise.all(selected.map(readFile));
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...previews],
      }));
      setPendingFiles((prev) => [...prev, ...selected]);
      setUploadSuccess(
        isApiMode
          ? `${previews.length} image(s) queued. Click Save to upload with product.`
          : `${previews.length} image preview(s) added locally.`
      );
    } catch (err) {
      setUploadError(err?.message || 'Could not read selected image file(s).');
    } finally {
      setUploadLoading(false);
    }
  };

  const removeImage = async (idx) => {
    setUploadError('');
    setUploadSuccess('');

    if (isApiMode && editingId) {
      const existingProd = products.find((p) => p.id === editingId);
      const rawEntry = existingProd?.rawImages?.[idx];
      const publicId = rawEntry?.publicId || rawEntry?.public_id;
      if (publicId) {
        setUploadLoading(true);
        try {
          const res = await deleteProductImage(editingId, publicId);
          if (res?.ok) {
            setForm((prev) => ({
              ...prev,
              images: Array.isArray(res?.data?.images)
                ? res.data.images
                : prev.images.filter((_, i) => i !== idx),
            }));
            setUploadSuccess('Image removed from server.');
          } else {
            setUploadError(res?.message || 'Failed to delete image from server.');
          }
        } finally {
          setUploadLoading(false);
        }
        return;
      }
    }

    const removedImg = form.images[idx];
    if (typeof removedImg === 'string' && removedImg.startsWith('data:')) {
      const dataIdx = form.images
        .slice(0, idx)
        .filter((img) => typeof img === 'string' && img.startsWith('data:')).length;
      setPendingFiles((prev) => prev.filter((_, i) => i !== dataIdx));
    }

    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const imageMismatches = useMemo(
    () => detectImageCategoryMismatch(form.category, form.images),
    [form.category, form.images]
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if (imageMismatches.length > 0) {
      setSaveError(
        `Product image belongs to ${imageMismatches[0].foundCategory} instead of ${form.category}. Remove mismatched image(s) before saving.`
      );
      return;
    }

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setSaveError('Product Name is required.');
      return;
    }
    if (!form.category) {
      setSaveError('Please select a Category.');
      return;
    }
    const mrpNum = Number(form.mrp);
    const priceNum = Number(form.price);
    if (!Number.isFinite(mrpNum) || mrpNum <= 0) {
      setSaveError('Please enter a valid MRP greater than ₹0.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setSaveError('Please enter a valid Selling Price.');
      return;
    }
    if (priceNum > mrpNum) {
      setSaveError('Selling Price cannot be greater than MRP.');
      return;
    }

    const stockNum = form.stock === '' || form.stock === null ? 0 : Math.max(0, Number(form.stock) || 0);
    const finalSku = form.sku.trim() || generateAutoSku(form.category);

    // Strip blank specification fields; Brand comes from the single common Brand field
    const cleanSpecs = {};
    for (const [k, v] of Object.entries(form.specs || {})) {
      if (k.toLowerCase() === 'brand') continue;
      const val = typeof v === 'string' ? v.trim() : v;
      if (val !== undefined && val !== null && val !== '') {
        cleanSpecs[k] = val;
      }
    }
    if (form.brand.trim()) cleanSpecs.Brand = form.brand.trim();

    const matchedCat = categories.find(
      (c) => c.slug === form.category || c.id === form.category
    );
    const resolvedCategoryId = matchedCat?.id || '';
    if (isApiMode && !/^[a-fA-F0-9]{24}$/.test(String(resolvedCategoryId))) {
      setSaveError(
        `Selected category "${matchedCat?.name || form.category}" is not available on the backend yet. Please select a valid backend category.`
      );
      return;
    }

    const payload = {
      name: trimmedName,
      brand: form.brand.trim(),
      category: form.category,
      categoryId: resolvedCategoryId || undefined,
      subcategory: form.subcategory.trim(),
      description: form.description.trim(),
      mrp: mrpNum,
      price: priceNum,
      discount: mrpNum > priceNum ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0,
      stock: stockNum,
      availability:
        stockNum <= 0 ? 'Out of Stock' : stockNum <= 5 ? 'Low Stock' : 'In Stock',
      sku: finalSku,
      status: stockNum <= 0 ? 'Out of Stock' : form.status || 'Active',
      images: form.images.length ? form.images : [getCategoryFallback(form.category)],
      specs: cleanSpecs,
    };

    setSaving(true);
    try {
      const res = editingId
        ? await updateProduct(editingId, payload, pendingFiles)
        : await addProduct(payload, pendingFiles);

      if (res?.ok === false) {
        setSaveError(res.message || 'Failed to save product. Please try again.');
        return;
      }
      setPendingFiles([]);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const selectedCatObj = categories.find((c) => c.slug === form.category);

  // Dynamically load custom fields via GET /api/v1/categories/:id/fields in Live API mode
  useEffect(() => {
    if (!isApiMode || !modalOpen || !form.category) {
      setDynamicFields([]);
      return;
    }
    let active = true;
    const catRef = selectedCatObj?.id || form.category;
    getCategoryFields(catRef).then((res) => {
      if (!active) return;
      if (res?.ok && Array.isArray(res.data)) {
        setDynamicFields(res.data);
      } else {
        setDynamicFields([]);
      }
    });
    return () => {
      active = false;
    };
  }, [isApiMode, modalOpen, form.category, selectedCatObj?.id, getCategoryFields]);

  const specFields = (
    dynamicFields.length > 0
      ? dynamicFields.map((f) => (typeof f === 'string' ? f : f.label || f.name)).filter(Boolean)
      : CATEGORY_SPEC_FIELDS[form.category] || []
  ).filter((field) => String(field).toLowerCase() !== 'brand');
  const categoryAssetOptions = LOCAL_ASSETS_BY_CATEGORY[form.category] || [];
  const otherCategoryAssets = Object.entries(LOCAL_ASSETS_BY_CATEGORY).filter(
    ([slug]) => slug !== form.category
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Product Management</h1>
          <p className="text-sm text-slate-500">
            Category-wise management for Electronics, Electrical &amp; Furniture ({products.length} products).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSearchParams({ action: 'add' });
            openAdd();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add New Product
        </button>
      </div>

      {/* Category Quick Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { slug: 'all', name: 'All Categories', count: products.length },
          ...categories.map((c) => ({
            slug: c.slug,
            name: c.name,
            count: products.filter((p) => p.category === c.slug).length,
          })),
        ].map((tab) => (
          <button
            key={tab.slug}
            type="button"
            onClick={() => {
              setCatFilter(tab.slug);
              setSubFilter('all');
              setPage(1);
            }}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              catFilter === tab.slug
                ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.name} ({tab.count})
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by product name, brand, subcategory, or SKU..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        {filterCatObj && (
          <select
            value={subFilter}
            onChange={(e) => { setSubFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="all">All {filterCatObj.name} Subcategories</option>
            {filterCatObj.subcategories.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
          <option value="Draft">Draft</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
        >
          <option value="newest">Sort: Default</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="stock-asc">Stock: Low to High</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">SKU</th>
                <th className="px-4 py-3.5">Category / Type</th>
                <th className="px-4 py-3.5">Price / MRP</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((product) => {
                const fallback = getCategoryFallback(product.category);
                const disc =
                  product.mrp > product.price
                    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
                    : 0;
                return (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images?.[0] || fallback}
                          alt={product.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = fallback;
                          }}
                          className="h-11 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"
                        />
                        <div className="min-w-0 max-w-[240px]">
                          <p className="truncate font-semibold text-slate-900">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700 whitespace-nowrap">
                      <span className="font-semibold">{product.category}</span>
                      {product.subcategory && (
                        <span className="block text-[11px] text-slate-500">{product.subcategory}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-slate-900">{formatINR(product.price)}</p>
                      <p className="text-xs text-slate-400">
                        <span className="line-through">{formatINR(product.mrp)}</span>
                        {disc > 0 && (
                          <span className="ml-1.5 font-semibold text-rose-600">-{disc}%</span>
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                      {product.stock}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={product.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                    No products match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
            <span>
              Page {page} of {totalPages} ({filtered.length} products)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Product' : 'Add New Product'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Product Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., CrystalView 55-Inch 4K LED TV"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Brand <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                value={form.brand}
                onChange={(e) => setForm((prev) => ({ ...prev, brand: e.target.value }))}
                placeholder="e.g., Sony, Havells, OakCraft"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                SKU <span className="font-normal text-slate-400">(optional — auto-generated if blank)</span>
              </label>
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="Auto-generated if left blank"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => handleCategoryChangeInForm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Subcategory <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <select
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="">None / Select subcategory</option>
                {(selectedCatObj?.subcategories || []).map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">MRP (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                placeholder="e.g., 49999"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Selling Price (₹) *</label>
              <input
                type="number"
                required
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="Must be ≤ MRP"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Stock Quantity <span className="font-normal text-slate-400">(default 0)</span>
              </label>
              <input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Storefront Placement (Optional)</label>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { key: 'isTrending', label: 'Trending Product' },
                  { key: 'isBestSeller', label: 'Best Seller' },
                  { key: 'isSpecialDeal', label: 'Special Deals' },
                  { key: 'isRecommended', label: 'Recommended For You' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form[opt.key])}
                      onChange={(e) => setForm({ ...form, [opt.key]: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Write a clear product description..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            {/* Category-Specific Specifications */}
            <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                {selectedCatObj?.name} Specifications
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {specFields.map((field) => (
                  <div key={field}>
                    <label className="text-[11px] font-semibold text-slate-500">{field}</label>
                    <input
                      value={form.specs?.[field] || ''}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          specs: { ...prev.specs, [field]: e.target.value },
                        }))
                      }
                      placeholder={`Enter ${field}`}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Local Image Upload + Category-Checked Asset Picker */}
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">
                Product Images (Local upload preview & {selectedCatObj?.name} assets)
              </label>

              {imageMismatches.length > 0 && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-bold">Wrong Category Image Warning!</p>
                    <p className="mt-0.5">
                      You selected <strong>{form.category}</strong>, but {imageMismatches.length} image(s) come from{' '}
                      <strong>{imageMismatches[0].foundCategory}</strong>. Remove mismatched image(s) before saving.
                    </p>
                  </div>
                </div>
              )}

              {uploadError && (
                <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {uploadError}
                </div>
              )}
              {uploadSuccess && (
                <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                  {uploadSuccess}
                </div>
              )}

              <div className="mt-2 flex flex-wrap gap-3">
                {form.images.map((src, idx) => {
                  const isWrong = imageMismatches.some((m) => m.image === src);
                  return (
                    <div
                      key={`${src.slice(0, 40)}-${idx}`}
                      className={`group relative h-20 w-24 overflow-hidden rounded-xl border-2 bg-slate-100 ${
                        isWrong ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-200'
                      }`}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      {isWrong && (
                        <span className="absolute inset-x-0 bottom-0 bg-rose-600 py-0.5 text-center text-[9px] font-bold uppercase text-white">
                          Wrong Cat
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={uploadLoading}
                        onClick={() => removeImage(idx)}
                        aria-label="Delete image"
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white opacity-90 hover:opacity-100 disabled:opacity-50"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}

                <label
                  className={`flex h-20 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-500 transition ${
                    uploadLoading
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer hover:border-brand-500 hover:text-brand-600'
                  }`}
                >
                  {uploadLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
                      <span>Uploading</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-5 w-5" />
                      <span>Upload</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    disabled={uploadLoading}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-semibold text-emerald-700">
                  Recommended local {selectedCatObj?.name} assets:
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {categoryAssetOptions.map((asset) => (
                    <button
                      key={asset}
                      type="button"
                      title={asset}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.includes(asset)
                            ? prev.images
                            : [...prev.images, asset],
                        }))
                      }
                      className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 border-emerald-200 transition hover:border-emerald-500"
                    >
                      <img src={asset} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <details className="mt-2">
                <summary className="cursor-pointer text-[11px] text-slate-400 hover:text-slate-600">
                  Test cross-category validation (other category images)
                </summary>
                <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1">
                  {otherCategoryAssets.flatMap(([, list]) => list.slice(0, 2)).map((asset) => (
                    <button
                      key={asset}
                      type="button"
                      title={asset}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.includes(asset)
                            ? prev.images
                            : [...prev.images, asset],
                        }))
                      }
                      className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 opacity-70 hover:opacity-100"
                    >
                      <img src={asset} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </details>
            </div>
          </div>

          {saveError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {saveError}
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setModalOpen(false);
                setSearchParams({});
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Back to Products
            </button>
            <button
              type="submit"
              disabled={imageMismatches.length > 0 || saving || uploadLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteProduct(deleteTarget.id)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}" from the catalogue?`}
      />
    </div>
  );
}
