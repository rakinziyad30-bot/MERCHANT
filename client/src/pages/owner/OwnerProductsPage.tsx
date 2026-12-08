import { Box, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/EmptyState";
import { ImageUploadField } from "../../components/ImageUploadField";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { StatusBadge } from "../../components/StatusBadge";
import { useToast } from "../../hooks/useToast";
import { getApiErrorMessage } from "../../services/api";
import {
  createOwnerProduct,
  deleteOwnerProduct,
  fetchOwnerProducts,
  fetchOwnerStores,
  updateOwnerProduct,
} from "../../services/ownerApi";
import { fetchCategories } from "../../services/storefrontApi";
import type { Category, Product, ProductStatus, Store } from "../../types";
import { formatCurrency, resolveMediaUrl } from "../../utils/format";

export function OwnerProductsPage() {
  const { showToast } = useToast();
  const [stores, setStores] = useState<Store[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterStoreId, setFilterStoreId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [storeId, setStoreId] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [status, setStatus] = useState<ProductStatus>("ACTIVE");
  const [imageUrl, setImageUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadInitial() {
    setLoading(true);
    try {
      const [st, cats, prods] = await Promise.all([
        fetchOwnerStores(),
        fetchCategories(),
        fetchOwnerProducts(),
      ]);
      setStores(st);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      showToast("Failed to load products", "error", getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  async function refreshProducts() {
    try {
      const list = await fetchOwnerProducts({
        storeId: filterStoreId ? Number(filterStoreId) : undefined,
        status: filterStatus || undefined,
        search: search.trim() || undefined,
      });
      setProducts(list);
    } catch (err) {
      showToast("Failed to filter products", "error", getApiErrorMessage(err));
    }
  }

  useEffect(() => {
    if (loading) return;
    const t = window.setTimeout(() => {
      refreshProducts();
    }, 180);
    return () => window.clearTimeout(t);
  }, [filterStoreId, filterStatus, search]);

  function openCreate() {
    setEditingProduct(null);
    setStoreId(stores[0] ? String(stores[0].id) : "");
    setCategoryId(categories[0] ? String(categories[0].id) : "");
    setName("");
    setDescription("");
    setPrice("");
    setStock("10");
    setStatus("ACTIVE");
    setImageUrl("");
    setIsFeatured(false);
    setModalOpen(true);
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setStoreId(String(product.storeId));
    setCategoryId(product.categoryId ? String(product.categoryId) : "");
    setName(product.name);
    setDescription(product.description || "");
    setPrice(String(product.price));
    setStock(String(product.stock));
    setStatus(product.status);
    setImageUrl(product.imageUrl || "");
    setIsFeatured(product.isFeatured);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        storeId: Number(storeId),
        categoryId: categoryId ? Number(categoryId) : null,
        name,
        description: description.trim() || null,
        price: Number(price),
        stock: Number(stock),
        status,
        imageUrl: imageUrl.trim() || null,
        isFeatured,
      };

      if (editingProduct) {
        await updateOwnerProduct(editingProduct.id, payload);
        showToast("Product updated", "success");
      } else {
        await createOwnerProduct(payload);
        showToast("Product created", "success");
      }
      setModalOpen(false);
      await refreshProducts();
    } catch (err) {
      showToast("Could not save product", "error", getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    try {
      await deleteOwnerProduct(product.id);
      showToast("Product deleted", "info");
      await refreshProducts();
    } catch (err) {
      showToast("Cannot delete product", "error", getApiErrorMessage(err));
    }
  }

  if (loading) {
    return <LoadingSpinner fullPage label="Loading product catalog..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E1D8] pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
            Inventory Management
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">Products</h1>
        </div>

        <button
          type="button"
          disabled={stores.length === 0}
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#171715] px-4 py-2 text-xs font-medium text-white hover:bg-[#4D5D42] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          New Product
        </button>
      </div>

      {stores.length === 0 ? (
        <EmptyState
          icon={<Box className="h-5 w-5" />}
          title="Create a store first"
          description="Products belong to a store. Create your first storefront before adding products."
          action={
            <Link
              to="/owner/stores"
              className="rounded-md bg-[#4D5D42] px-4 py-2 text-xs font-medium text-white"
            >
              Go to Stores
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full rounded-md border border-[#E5E1D8] bg-white py-1.5 pr-3 pl-9 text-sm focus:border-[#4D5D42] focus:outline-none"
              />
            </div>

            <select
              value={filterStoreId}
              onChange={(e) => setFilterStoreId(e.target.value)}
              className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm"
            >
              <option value="">All My Stores</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {products.length === 0 ? (
            <EmptyState
              icon={<Box className="h-5 w-5" />}
              title="No products found"
              description="Add a new product to publish it to your storefront catalog."
              action={
                <button
                  type="button"
                  onClick={openCreate}
                  className="rounded-md bg-[#171715] px-4 py-2 text-xs font-medium text-white"
                >
                  Create Product
                </button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E5E1D8] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E1D8] bg-[#FAF9F6] text-xs font-medium text-[#5C5B56]">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Store</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E1D8]">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF9F6]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveMediaUrl(
                                p.imageUrl,
                                "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80"
                              )}
                              alt={p.name}
                              className="h-10 w-10 rounded border border-[#E5E1D8] object-cover"
                            />
                            <div>
                              <p className="font-medium text-[#171715]">{p.name}</p>
                              {p.isFeatured && (
                                <span className="font-mono text-[10px] text-[#4D5D42] uppercase">
                                  Featured
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#5C5B56]">{p.store.name}</td>
                        <td className="px-4 py-3 text-xs text-[#5C5B56]">
                          {p.category?.name || "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-medium text-[#171715]">
                          {formatCurrency(p.price)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#171715]">
                          {p.stock}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="rounded border border-[#E5E1D8] p-1.5 text-[#5C5B56] hover:bg-[#EFECE6] hover:text-[#171715]"
                              title="Edit product"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              className="rounded border border-[#E5E1D8] p-1.5 text-red-700 hover:bg-red-50"
                              title="Delete product"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171715]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#E5E1D8] bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-3">
              <h2 className="text-lg font-semibold text-[#171715]">
                {editingProduct ? "Edit Product" : "Create New Product"}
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
                  <label className="block text-xs font-medium text-[#171715]">Store *</label>
                  <select
                    required
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171715]">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171715]">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Heavyweight Boxy Overshirt"
                  className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171715]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Materials, dimensions, care notes..."
                  className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#171715]">
                    Price (USD) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="120.00"
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 font-mono text-sm focus:border-[#4D5D42] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">Stock *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 font-mono text-sm focus:border-[#4D5D42] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] px-3 py-2 text-sm focus:border-[#4D5D42] focus:outline-none"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
              </div>

              <ImageUploadField
                label="Product Image"
                value={imageUrl}
                onChange={setImageUrl}
                aspectClass="h-24 w-20"
              />

              <label className="flex items-center gap-2 text-xs font-medium text-[#171715]">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#4D5D42]"
                />
                Feature this product on the marketplace homepage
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
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
