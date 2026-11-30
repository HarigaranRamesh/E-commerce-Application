import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import PublicLayout from "./PublicLayout";

// Lazy load pages
const Home = lazy(() => import("./Components/Pages/Home/Home"));
const Category = lazy(() => import("./Components/Pages/Categories/Category"));
const CategoryDetail = lazy(() => import("./Components/Pages/Categories/CategoryDetail"));
const Wishlist = lazy(() => import("./Components/Pages/Wishlist/Wishlist"));
const Bag = lazy(() => import("./Components/Pages/Bag/Bag"));
const Checkout = lazy(() => import("./Components/Pages/Checkout/Checkout.jsx"));
const Login = lazy(() => import("./Components/Pages/Login/Login"));
const Signup = lazy(() => import("./Components/Pages/Signup/Signup"));
const ForgotPassword = lazy(() => import("./Components/Pages/Login/ForgotPassword"));
const Profile = lazy(() => import("./Components/Pages/Profile/Profile"));
const MyOrders = lazy(() => import("./Components/Pages/Profile/MyOrders"));
const ProductDetail = lazy(() => import("./Components/Pages/ProductDetail/ProductDetail"));
const SearchResults = lazy(() => import("./Components/Pages/Search/SearchResults"));
const OrderDetail = lazy(() => import("./Components/Pages/Order/OrderDetail"));
const OrderConfirmation = lazy(() => import("./Components/Pages/Order/OrderConfirmation"));

// Legal & Information Pages (Lazy load)
const FAQ = lazy(() => import("./Components/Pages/Legal/FAQ"));
const PrivacyPolicy = lazy(() => import("./Components/Pages/Legal/PrivacyPolicy"));
const TermsConditions = lazy(() => import("./Components/Pages/Legal/TermsConditions"));
const ShippingReturns = lazy(() => import("./Components/Pages/Legal/ShippingReturns"));

// Admin Components (Lazy load)
const AdminLayout = lazy(() => import("./Components/Admin/AdminLayout"));
const DashboardData = lazy(() => import("./Components/Admin/DashboardData"));
const UserList = lazy(() => import("./Components/Admin/UserList"));
const OrderList = lazy(() => import("./Components/Admin/OrderList"));
const ProductListAdmin = lazy(() => import("./Components/Admin/ProductListAdmin"));
const ProductEdit = lazy(() => import("./Components/Admin/ProductEdit"));
const StrapiManager = lazy(() => import("./Components/Admin/StrapiManager"));
const AdminRoute = lazy(() => import("./Components/Admin/AdminRoute"));

import { AuthProvider } from "./Context/AuthContext";
import { CartProvider } from "./Context/CartContext";
import { WishlistProvider } from "./Context/WishlistContext";
import { SiteProvider } from "./Context/SiteContext";
import { Toaster } from "react-hot-toast";
import ScrollToTop from "./Components/Common/ScrollToTop";
import Chatbot from "./Components/Common/Chatbot/Chatbot";

function App() {
  return (
    <SiteProvider>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
          <Toaster
            position="top-right"
            gutter={10}
            toastOptions={{
              duration: 3000,
              style: {
                background: "#ffffff",
                color: "#121c2d",
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                fontSize: "13.5px",
                fontWeight: "500",
                lineHeight: "1.45",
                padding: "12px 16px",
                borderRadius: "4px",
                boxShadow: "0 4px 16px rgba(18, 28, 45, 0.08), 0 1px 3px rgba(18, 28, 45, 0.05)",
                border: "1px solid #e1e3ea",
                borderLeft: "4px solid #0263e0",
                minWidth: "300px",
                maxWidth: "420px",
              },
              success: {
                duration: 2500,
                style: {
                  borderLeft: "4px solid #008b5c",
                },
                iconTheme: {
                  primary: "#008b5c",
                  secondary: "#ffffff",
                },
              },
              error: {
                duration: 3500,
                style: {
                  borderLeft: "4px solid #d9383a",
                },
                iconTheme: {
                  primary: "#d9383a",
                  secondary: "#ffffff",
                },
              },
            }}
          />
          <Suspense fallback={<div className="loading-container"><div className="spinner"></div></div>}>
            <Routes>
              {/* Public Routes - Wrapped in PublicLayout */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/Category" element={<Category />} />
                <Route
                  path="/category/:categoryName"
                  element={<CategoryDetail />}
                />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/Wishlist" element={<Wishlist />} />
                <Route path="/wishlist" element={<Wishlist />} />
                <Route path="/bag" element={<Bag />} />
                <Route path="/Bag" element={<Bag />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/Checkout" element={<Checkout />} />
                <Route path="/product/:productId" element={<ProductDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ForgotPassword />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/my-orders" element={<MyOrders />} />
                <Route path="/order/:id" element={<OrderDetail />} />
                <Route path="/order-confirmation/:id" element={<OrderConfirmation />} />
                <Route path="/order-confirmation" element={<OrderConfirmation />} />
                <Route path="/booking-confirmation/:id" element={<OrderConfirmation />} />
                <Route path="/booking-confirmation" element={<OrderConfirmation />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsConditions />} />
                <Route path="/shipping" element={<ShippingReturns />} />
              </Route>

              {/* Admin Routes - Isolated from Public Layout */}
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardData />} />
                  <Route path="users" element={<UserList />} />
                  <Route path="orders" element={<OrderList />} />
                  <Route path="products" element={<ProductListAdmin />} />
                  <Route path="strapi-cms" element={<StrapiManager />} />
                  <Route path="product/new" element={<ProductEdit />} />
                  <Route path="product/:id/edit" element={<ProductEdit />} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
          <Chatbot />
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
    </SiteProvider>
  );
}

export default App;
