import React, { useState } from 'react';
import { Edit2, FolderTree, Plus, Trash2 } from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function CategoriesPage() {
  const { categories, products, addCategory, updateCategory, deleteCategory } = useAdmin();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'Active',
    subText: '',
    customFieldsText: '[]',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const openAdd = () => {
    setEditing(null);
    setSaveError('');
    setImageFile(null);
    setImagePreview('');
    setForm({ name: '', description: '', status: 'Active', subText: '', customFieldsText: '[]' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setSaveError('');
    setImageFile(null);
    setImagePreview(cat.image || '');
    setForm({
      name: cat.name,
      description: cat.description,
      status: cat.status,
      subText: (cat.subcategories || []).join(', '),
      customFieldsText: JSON.stringify(cat.customFields || [], null, 2),
    });
    setModalOpen(true);
  };

  const [saveError, setSaveError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    let customFields = [];
    try {
      const parsed = JSON.parse(form.customFieldsText || '[]');
      if (!Array.isArray(parsed)) throw new Error('customFields must be a JSON array.');
      customFields = parsed;
    } catch (err) {
      setSaveError(`Invalid customFields JSON: ${err.message}`);
      return;
    }
    const subcategories = form.subText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = editing
      ? await updateCategory(
          editing.id,
          {
            name: form.name,
            description: form.description,
            status: form.status,
            subcategories,
            customFields,
          },
          imageFile
        )
      : await addCategory(
          {
            name: form.name,
            description: form.description,
            status: form.status,
            subcategories,
            customFields,
          },
          imageFile
        );
    if (res?.ok === false) {
      setSaveError(res.message || 'Failed to save category.');
      return;
    }
    setImageFile(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Category Management</h1>
          <p className="text-sm text-slate-500">
            Strictly Electronics, Electrical & Furniture categories permitted.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {categories.map((cat) => {
          const count = products.filter((p) => p.category === cat.slug).length;
          return (
            <div
              key={cat.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <FolderTree className="h-5 w-5" />
                </div>
                <StatusBadge status={cat.status} />
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-900">{cat.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{cat.description}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {(cat.subcategories || []).map((sub) => (
                  <span
                    key={sub}
                    className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                  >
                    {sub}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-5">
                <span className="text-xs font-bold text-slate-700">{count} Products</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600">Category Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Subcategories (comma separated)</label>
            <input
              value={form.subText}
              onChange={(e) => setForm({ ...form, subText: e.target.value })}
              placeholder="e.g., Chandeliers, Ceiling Fans, Lamps"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Category Image (optional)</label>
            <div className="mt-1 flex items-center gap-3">
              {imagePreview && (
                <img src={imagePreview} alt="" className="h-12 w-16 rounded-lg border border-slate-200 object-cover" />
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setImageFile(file);
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => setImagePreview(typeof reader.result === 'string' ? reader.result : '');
                    reader.readAsDataURL(file);
                  }
                }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">
              Custom Fields (JSON array)
            </label>
            <textarea
              rows={3}
              value={form.customFieldsText}
              onChange={(e) => setForm({ ...form, customFieldsText: e.target.value })}
              placeholder='[{"name":"brand","label":"Brand","type":"text"}]'
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-xs focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          {saveError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {saveError}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteCategory(deleteTarget.id)}
        title="Delete Category"
        message={`Remove category "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
