import { Link, Route, Routes } from "react-router";
import { Layout } from "./components/Layout.tsx";
import { PublicOnly, RequireAuth } from "./components/RequireAuth.tsx";
import { AuthPage } from "./pages/AuthPage.tsx";
import { BrowsePage } from "./pages/BrowsePage.tsx";
import { CreateListingPage } from "./pages/CreateListingPage.tsx";
import { EditListingPage } from "./pages/EditListingPage.tsx";
import { ListingDetailsPage } from "./pages/ListingDetailsPage.tsx";
import { MyListingsPage } from "./pages/MyListingsPage.tsx";
import "./App.css";

function NotFoundPage() {
  return (
    <div className="empty-state">
      <h1>Page not found</h1>
      <Link to="/" className="text-button">Go to the marketplace</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route element={<PublicOnly />}>
          {/* key: switching tabs mounts a fresh form (resets loading/error state) */}
          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route index element={<BrowsePage />} />
          <Route path="/listings/new" element={<CreateListingPage />} />
          <Route path="/listings/:id" element={<ListingDetailsPage />} />
          <Route path="/listings/:id/edit" element={<EditListingPage />} />
          <Route path="/my-listings" element={<MyListingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
