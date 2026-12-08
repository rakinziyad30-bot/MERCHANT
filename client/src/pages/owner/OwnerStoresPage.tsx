import { ExternalLink, Loader2, Pencil, Plus, Store as StoreIcon, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState";
import { ImageUploadField } from "../../components/ImageUploadField";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { getApiErrorMessage } from "../../services/api";
import {
  createOwnerStore,
  deleteOwnerStore,
  fetchOwnerStores,
  updateOwnerStore,
} from "../../services/ownerApi";
import type { Store } from "../../types";
import { formatCurrency, resolveMediaUrl } from "../../utils/format";

export function OwnerStoresPage() {
  const { showToast } = useToast();
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadStores() {
    setLoading(true);
    try {
      const list = await fetchOwnerStores();
      setStores(list);
    } catch (err) {
      showToast("Failed to load stores", "error", getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStores();
  }, []);

  function openCreate() {
    setEditingStore(null);
    setName("");
    setSlug("");
    setDescription("");
    setLogoUrl("");
    setBannerUrl("");
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(store: Store) {
    setEditingStore(store);
    setName(store.name);
    setSlug(store.slug);
    setDescription(store.description || "");
    setLogoUrl(store.logoUrl || "");
    setBannerUrl(store.bannerUrl || "");
    setIsActive(store.isActive);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug.trim() || undefined,
        description: description.trim() || null,
        logoUrl: logoUrl.trim() || null,
        bannerUrl: bannerUrl.trim() || null,
        isActive,
      };

      if (editingStore) {
        await updateOwnerStore(editingStore.id, payload);
        showToast("Store updated", "success");
      } else {
        await createOwnerStore(payload);
        showToast("Store created", "success");
      }
      setModalOpen(false);
      await loadStores();
    } catch (err) {
      showToast("Could not save store", "error", getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(store: Store) {
    if (!window.confirm(`Delete store "${store.name}" and its products?`)) return;
    try {
      await deleteOwnerStore(store.id);
      showToast("Store deleted", "info");
      await loadStores();
    } catch (err) {
      showToast("Cannot delete store", "error", getApiErrorMessage(err));
    }
  }

  if (loading) {
    return <LoadingSpinner fullPage label="Loading your stores..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E1D8] pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
            Multi-Store Management
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">Stores</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#171715] px-4 py-2 text-xs font-medium text-white hover:bg-[#4D5D42]"
        >
          <Plus className="h-4 w-4" />
          New Store
        </button>
      </div>

      {stores.length === 0 ? (
        <EmptyState
          icon={<StoreIcon className="h-5 w-5" />}
          title="No stores created yet"
          description="You can create and manage multiple independent storefronts from this account."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-md bg-[#4D5D42] px-4 py-2 text-xs font-medium text-white"
            >
              Create Your First Store
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {stores.map((store) => (
            <div
              key={store.id}
              className="flex flex-col overflow-hidden rounded-lg border border-[#E5E1D8] bg-white"
            >
              <div className="relative h-32 bg-[#EFECE6]">
                {store.bannerUrl && (
                  <img
                    src={resolveMediaUrl(store.bannerUrl)}
                    alt={store.name}
                    className="h-full w-full object-cover"
                  />
                )}
                <span
                  className={`absolute top-3 right-3 rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${
                    store.isActive
                      ? "border-[#D4DFC9] bg-[#EBF0E6] text-[#3B4832]"
                      : "border-stone-200 bg-white text-stone-500"
                  }`}
                >
                  {store.isActive ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#E5E1D8] bg-[#FAF9F6]">
                    {store.logoUrl ? (
                      <img
                        src={resolveMediaUrl(store.logoUrl)}
                        alt={store.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <StoreIcon className="h-5 w-5 text-[#5C5B56]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-[#171715]">
                      {store.name}
                    </h2>
                    <p className="font-mono text-xs text-[#8C8A82]">/stores/{store.slug}</p>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 flex-1 text-sm text-[#5C5B56]">
                  {store.description || "No description provided."}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-3 text-center">
                  <div>
                    <span className="block text-[11px] text-[#8C8A82]">Products</span>
                    <span className="font-mono text-sm font-semibold text-[#171715]">
                      {store.productCount ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#8C8A82]">Orders</span>
                    <span className="font-mono text-sm font-semibold text-[#171715]">
                      {store.orderCount ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#8C8A82]">Revenue</span>
                    <span className="font-mono text-sm font-semibold text-[#171715]">
                      {formatCurrency(store.totalRevenue ?? 0)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5E1D8] pt-4">
                  <Link
                    to={`/stores/${store.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4D5D42] hover:underline"
                  >
                    View storefront
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(store)}
                      className="inline-flex items-center gap-1 rounded border border-[#E5E1D8] px-2.5 py-1.5 text-xs font-medium text-[#171715] hover:bg-[#EFECE6]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(store)}
                      className="inline-flex items-center gap-1 rounded border border-[#E5E1D8] px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Store Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171715]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#E5E1D8] bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-3">
              <h2 className="text-lg font-semibold text-[#171715]">
                {editingStore ? "Edit Store" : "Create New Store"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[#5C5B56] hover:bg-[#EFECE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#171715]">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Atelier Kanso"
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">
                    Store Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) =>
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                    }
                    placeholder="atelier-kanso"
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] font-mono text-sm px-3 py-2 focus:border-[#4D5D42] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171715]">
                  Store Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your studio, aesthetic, and product focus..."
                  className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                />
              </div>

              <ImageUploadField
                label="Store Logo"
                value={logoUrl}
                onChange={setLogoUrl}
                aspectClass="h-16 w-16"
              />

              <ImageUploadField
                label="Store Banner"
                value={bannerUrl}
                onChange={setBannerUrl}
                aspectClass="h-20 w-36"
              />

              <label className="flex items-center gap-2 text-xs font-medium text-[#171715]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#4D5D42]"
                />
                Storefront is active and visible to customers
              </label>

              <div className="flex justify-end gap-2 border-t border-[#E5E1D8] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#E5E1D8] px-4 py-2 text-xs font-medium text-[#5C5B56] hover:bg-[#EFECE6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#171715] px-4 py-2 text-xs font-medium text-white hover:bg-[#4D5D42] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingStore ? "Save Changes" : "Create Store"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
