import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { EmptyState } from "./components/EmptyState";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ToastContainer } from "./components/ToastContainer";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { StorefrontLayout } from "./layouts/StorefrontLayout";
import { CartPage } from "./pages/CartPage";
import { CatalogPage } from "./pages/CatalogPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrdersPage } from "./pages/OrdersPage";
import { PaymentDetailPage } from "./pages/PaymentDetailPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { RegisterPage } from "./pages/RegisterPage";
import { StorePage } from "./pages/StorePage";
import { StoresDirectoryPage } from "./pages/StoresDirectoryPage";
import { OwnerDashboardPage } from "./pages/owner/OwnerDashboardPage";
import { OwnerOrdersPage } from "./pages/owner/OwnerOrdersPage";
import { OwnerPaymentsPage } from "./pages/owner/OwnerPaymentsPage";
import { OwnerProductsPage } from "./pages/owner/OwnerProductsPage";
import { OwnerStoresPage } from "./pages/owner/OwnerStoresPage";

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <EmptyState
        title="Page not found"
        description="The page you are looking for does not exist or has been moved."
        action={
          <Link
            to="/"
            className="rounded-md bg-[#171715] px-5 py-2.5 text-sm font-medium text-white"
          >
            Back to Home
          </Link>
        }
      />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* Public & Customer Storefront */}
              <Route element={<StorefrontLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/catalog" element={<CatalogPage />} />
                <Route path="/stores" element={<StoresDirectoryPage />} />
                <Route path="/stores/:slug" element={<StorePage />} />
                <Route path="/products/:id" element={<ProductDetailPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                      <CartPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                      <CheckoutPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                      <OrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders/:orderId"
                  element={
                    <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                      <OrderDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders/:orderId/payment"
                  element={
                    <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                      <PaymentDetailPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Owner Studio Dashboard */}
              <Route
                path="/owner"
                element={
                  <ProtectedRoute allowedRoles={["OWNER"]}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<OwnerDashboardPage />} />
                <Route path="stores" element={<OwnerStoresPage />} />
                <Route path="products" element={<OwnerProductsPage />} />
                <Route path="orders" element={<OwnerOrdersPage />} />
                <Route path="payments" element={<OwnerPaymentsPage />} />
              </Route>
            </Routes>
            <ToastContainer />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
