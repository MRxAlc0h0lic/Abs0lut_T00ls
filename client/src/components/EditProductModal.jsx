import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ImagePlus, Save, RotateCcw, Link2, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { emitProductUpdated } from '../lib/productEvents';
import ProductImage from './ProductImage';
import { apiFetch } from '../lib/api';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const specsToText = (specs) =>
    specs && typeof specs === 'object'
        ? Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join('\n')
        : '';

const formFromProduct = (p) => ({
    name: p.name || '',
    price: p.price ?? '',
    stock: p.stock ?? 0,
    description: p.description || '',
    category: p.category || '',
    tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
    specs: specsToText(p.specs),
    imageUrl: p.image || ''
});

const inputClass =
    'w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 text-sm focus:border-brand-400';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-1.5 font-mono-tech';

/**
 * Edit an existing product in place: image, title, description, price (+ stock and
 * advanced fields). Only fields that actually changed are sent, so a quick price
 * edit can never wipe specs or tags. On success the updated product is broadcast
 * so every visible card / page / cart line refreshes immediately.
 */
const EditProductModal = ({ product, onClose, onSaved }) => {
    const { user } = useAuth();
    const uid = useId();
    const dialogRef = useRef(null);
    const firstFieldRef = useRef(null);
    const fileInputRef = useRef(null);

    const [initial] = useState(() => formFromProduct(product));
    const [form, setForm] = useState(initial);
    const [file, setFile] = useState(null);
    const [filePreview, setFilePreview] = useState('');
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        let alive = true;
        apiFetch('/api/categories')
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => alive && setCategories(Array.isArray(data) ? data : []))
            .catch(() => {});
        return () => { alive = false; };
    }, []);

    // Focus, scroll lock and Escape-to-close
    useEffect(() => {
        firstFieldRef.current?.focus();
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => {
            if (e.key === 'Escape' && !saving) onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose, saving]);

    useEffect(() => () => {
        if (filePreview) URL.revokeObjectURL(filePreview);
    }, [filePreview]);

    const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const pickFile = (f) => {
        if (!f) return;
        if (!IMAGE_TYPES.includes(f.type)) {
            setError('Image must be a JPG, PNG or WebP file.');
            return;
        }
        if (f.size > MAX_IMAGE_BYTES) {
            setError('Image is too large (max 5 MB).');
            return;
        }
        setError('');
        setFile(f);
        setFilePreview(URL.createObjectURL(f));
    };

    const clearFile = () => {
        setFile(null);
        setFilePreview('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const previewSrc = filePreview || form.imageUrl.trim() || '';

    const changedFields = () => {
        const out = {};
        const trimmed = (k) => String(form[k]).trim();
        if (trimmed('name') !== initial.name.trim()) out.name = trimmed('name');
        if (Number(form.price) !== Number(initial.price)) out.price = Number(form.price);
        if (String(form.stock) !== String(initial.stock)) out.stock = Number(form.stock);
        if (trimmed('description') !== initial.description.trim()) out.description = trimmed('description');
        if (trimmed('category').toLowerCase() !== initial.category.toLowerCase()) out.category = trimmed('category');
        if (trimmed('tags') !== initial.tags.trim()) {
            out.tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean);
        }
        if (trimmed('specs') !== initial.specs.trim()) out.specs = trimmed('specs');
        if (!file && trimmed('imageUrl') !== initial.imageUrl.trim()) out.image = trimmed('imageUrl');
        return out;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const name = form.name.trim();
        const price = Number(form.price);
        const stock = Number(form.stock);
        if (!name) return setError('Title is required.');
        if (form.price === '' || !Number.isFinite(price) || price < 0) return setError('Price must be a number of 0 or more.');
        if (form.stock === '' || !Number.isInteger(stock) || stock < 0) return setError('Stock must be a whole number of 0 or more.');
        const url = form.imageUrl.trim();
        if (!file && url && !/^\/(?!\/)/.test(url) && !/^https?:\/\//i.test(url)) {
            return setError('Image URL must start with / or http(s)://');
        }

        const changes = changedFields();
        if (!file && Object.keys(changes).length === 0) {
            onClose();
            return;
        }

        setSaving(true);
        try {
            let body;
            const headers = { Authorization: `Bearer ${user?.token}` };
            if (file) {
                body = new FormData();
                for (const [k, v] of Object.entries(changes)) {
                    body.append(k, Array.isArray(v) ? JSON.stringify(v) : String(v));
                }
                body.append('image', file);
            } else {
                headers['Content-Type'] = 'application/json';
                body = JSON.stringify(changes);
            }
            const res = await apiFetch(`/api/products/${product.id}`, { method: 'PATCH', headers, body });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || `Save failed (${res.status})`);

            const updated = data.product || { ...product, ...changes };
            emitProductUpdated(updated);
            onSaved?.(updated);
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const dirty = Boolean(file) || Object.keys(changedFields()).length > 0;

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-neutral-950/70 backdrop-blur-sm animate-fade-in-up"
            onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${uid}-title`}
                className="surface w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl"
            >
                <form onSubmit={handleSubmit}>
                    <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-neutral-200 bg-white dark:bg-neutral-900">
                        <div className="min-w-0">
                            <p className="terminal-label">edit product #{product.id}</p>
                            <h2 id={`${uid}-title`} className="text-lg font-bold truncate">{initial.name}</h2>
                        </div>
                        <button type="button" onClick={onClose} disabled={saving} className="p-2 rounded-lg text-neutral-500 hover:text-brand-500 hover:bg-neutral-100" aria-label="Close">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6 grid gap-6 sm:grid-cols-[180px_1fr]">
                        {/* Image */}
                        <div className="space-y-3">
                            <span className={labelClass}>Image</span>
                            <div
                                className={`relative rounded-2xl overflow-hidden border-2 border-dashed transition ${dragging ? 'border-brand-400' : 'border-transparent'}`}
                                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
                            >
                                <ProductImage src={previewSrc} alt="Product preview" className="aspect-[3/4] rounded-2xl" />
                                {file && (
                                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-mono-tech bg-brand-500 text-white">new</span>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 text-xs font-semibold hover:border-brand-400 hover:text-brand-500 transition">
                                    <Upload className="w-3.5 h-3.5" /> {file ? 'Change' : 'Upload'}
                                </button>
                                {file && (
                                    <button type="button" onClick={clearFile} className="px-3 py-2 rounded-xl border border-neutral-200 text-xs text-neutral-500 hover:text-red-500" title="Discard new image" aria-label="Discard new image">
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
                            <p className="text-[11px] text-neutral-500 flex items-center gap-1"><ImagePlus className="w-3 h-3" /> JPG / PNG / WebP, max 5 MB. Drag &amp; drop works too.</p>
                        </div>

                        {/* Text + price */}
                        <div className="space-y-4">
                            <div>
                                <label htmlFor={`${uid}-name`} className={labelClass}>Title</label>
                                <input id={`${uid}-name`} ref={firstFieldRef} className={inputClass} value={form.name} onChange={set('name')} maxLength={160} required />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor={`${uid}-price`} className={labelClass}>Price (EGP)</label>
                                    <input id={`${uid}-price`} type="number" inputMode="decimal" min="0" step="0.01" className={inputClass} value={form.price} onChange={set('price')} required />
                                </div>
                                <div>
                                    <label htmlFor={`${uid}-stock`} className={labelClass}>Stock</label>
                                    <input id={`${uid}-stock`} type="number" inputMode="numeric" min="0" step="1" className={inputClass} value={form.stock} onChange={set('stock')} required />
                                </div>
                            </div>
                            <div>
                                <label htmlFor={`${uid}-desc`} className={labelClass}>Description</label>
                                <textarea id={`${uid}-desc`} rows={5} dir="auto" className={inputClass} value={form.description} onChange={set('description')} />
                            </div>
                            <div>
                                <label htmlFor={`${uid}-imgurl`} className={`${labelClass} flex items-center gap-1`}><Link2 className="w-3 h-3" /> Or image URL / path</label>
                                <input id={`${uid}-imgurl`} className={inputClass} value={form.imageUrl} onChange={set('imageUrl')} disabled={Boolean(file)} placeholder="/catalog/photos/... or https://..." />
                            </div>

                            <details className="rounded-xl border border-neutral-200 px-4 py-3">
                                <summary className="cursor-pointer text-sm font-semibold text-neutral-600">More fields (category, tags, specs)</summary>
                                <div className="space-y-4 pt-4">
                                    <div>
                                        <label htmlFor={`${uid}-cat`} className={labelClass}>Category</label>
                                        <input id={`${uid}-cat`} list={`${uid}-cats`} className={inputClass} value={form.category} onChange={set('category')} />
                                        <datalist id={`${uid}-cats`}>
                                            {categories.map((c) => <option key={c.id} value={c.name} />)}
                                        </datalist>
                                    </div>
                                    <div>
                                        <label htmlFor={`${uid}-tags`} className={labelClass}>Tags (comma separated)</label>
                                        <input id={`${uid}-tags`} className={inputClass} value={form.tags} onChange={set('tags')} />
                                    </div>
                                    <div>
                                        <label htmlFor={`${uid}-specs`} className={labelClass}>Specs (one per line, Label: value)</label>
                                        <textarea id={`${uid}-specs`} rows={5} className={`${inputClass} font-mono-tech text-xs`} value={form.specs} onChange={set('specs')} />
                                    </div>
                                </div>
                            </details>
                        </div>
                    </div>

                    {error && (
                        <div role="alert" className="mx-6 mb-2 rounded-xl px-4 py-3 text-sm bg-red-50 text-red-600 border border-red-200">{error}</div>
                    )}

                    <div className="sticky bottom-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-neutral-200 bg-white dark:bg-neutral-900">
                        <button type="button" onClick={onClose} disabled={saving} className="btn-secondary !py-2.5 !px-5 text-sm">Cancel</button>
                        <button type="submit" disabled={saving || !dirty} className="btn-brand !py-2.5 !px-5 text-sm inline-flex items-center gap-2">
                            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default EditProductModal;
