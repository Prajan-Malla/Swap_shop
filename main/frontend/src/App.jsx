import { useState } from "react";
import {
  loginUser,
  registerUser,
  createListing,
  getListings,
  getListingById,
} from "./api.jsx";
import "./App.css";

const categories = [
  { id: 1, name: "Textbooks" },
  { id: 2, name: "Electronics" },
  { id: 3, name: "Furniture" },
  { id: 4, name: "Clothing" },
  { id: 5, name: "School Supplies" },
  { id: 6, name: "Dorm Items" },
  { id: 7, name: "Appliances" },
  { id: 8, name: "Books & Media" },
  { id: 9, name: "Sports" },
  { id: 10, name: "Other" },
];

function App() {
  const [page, setPage] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  const [listing, setListing] = useState({
    title: "",
    description: "",
    price: "",
    categoryId: "",
    image: null,
  });
  const [imagePreview, setImagePreview] = useState("");

  const [listings, setListings] = useState([]);
  const [listingPage, setListingPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingListings, setLoadingListings] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const [selectedListingId, setSelectedListingId] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function updateListingField(event) {
    const { name, value, files } = event.target;

    if (name === "image") {
      const file = files?.[0] || null;
      setListing((previous) => ({ ...previous, image: file }));
      setImagePreview(file ? URL.createObjectURL(file) : "");
      return;
    }

    setListing((previous) => ({ ...previous, [name]: value }));
  }

  async function loadListings(pageToLoad = 0) {
    if (loadingListings) return;

    setLoadingListings(true);
    setError("");

    try {
      const data = await getListings(pageToLoad);
      const newListings = data.listings || [];

      setListings((previous) =>
        pageToLoad === 0 ? newListings : [...previous, ...newListings]
      );
      setListingPage(pageToLoad);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setError(err.message || "Could not load listings.");
    } finally {
      setLoadingListings(false);
    }
  }

  async function openListingDetails(id) {
    setSelectedListingId(id);
    setSelectedListing(null);
    setPage("details");
    setError("");
    setLoadingDetails(true);

    try {
      const data = await getListingById(id);
      setSelectedListing(data.listing || data);
    } catch (err) {
      setError(err.message || "Could not load listing details.");
    } finally {
      setLoadingDetails(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      if (page === "register") {
        await registerUser(form);
        setMessage("Account created! You can now log in.");
        setPage("login");
        setForm({ name: "", email: form.email, password: "" });
      } else {
        const user = await loginUser({ email: form.email, password: form.password });
        setLoggedIn(true);
        setUserEmail(user.email || form.email);
        setForm({ name: "", email: form.email, password: "" });
        setPage("browse");
        await loadListings(0);
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateListing(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!listing.title.trim()) return setError("Please enter an item name.");
    if (Number(listing.price) <= 0) return setError("Price must be greater than zero.");
    if (!listing.categoryId) return setError("Please choose a category.");
    if (!listing.image) return setError("Please select an image for your item.");

    setLoading(true);

    try {
      await createListing({
        title: listing.title.trim(),
        description: listing.description.trim(),
        price: listing.price,
        categoryId: listing.categoryId,
        image: listing.image,
      });

      setMessage("Your listing was created successfully!");
      setListing({ title: "", description: "", price: "", categoryId: "", image: null });
      setImagePreview("");
      await loadListings(0);
      setPage("browse");
    } catch (err) {
      setError(err.message || "Could not create listing. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function changePage(nextPage) {
    setPage(nextPage);
    setError("");
    setMessage("");

    if (nextPage === "browse") {
      setSelectedListingId(null);
      setSelectedListing(null);
      loadListings(0);
    }
  }

  function logout() {
    setLoggedIn(false);
    setUserEmail("");
    setPage("login");
    setMessage("");
    setError("");
    setListings([]);
    setListingPage(0);
    setHasMore(true);
    setSelectedListing(null);
    setSelectedListingId(null);
  }

  function getImageUrl(imagePath) {
    if (!imagePath) return "";
    if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) return imagePath;
    return `http://localhost:8080/${imagePath.replace(/^\/+/, "")}`;
  }

  const filteredListings = listings.filter((item) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch = !term ||
      String(item.title || "").toLowerCase().includes(term) ||
      String(item.description || "").toLowerCase().includes(term) ||
      String(item.categoryName || "").toLowerCase().includes(term);

    const matchesCategory = selectedCategory === "all" ||
      String(item.categoryId ?? item.category?.id ?? "") === selectedCategory ||
      String(item.categoryName || "").toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="auth-page">
      <div className="page-glow page-glow-one" />
      <div className="page-glow page-glow-two" />

      <section className="auth-layout">
        <header className="brand-header">
          <div className="brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h18l-1.5 12h-15L3 8Z" />
              <path d="M8 9V6a4 4 0 0 1 8 0v3" />
            </svg>
          </div>
          <span>SWAP SHOP</span>
        </header>

        <section className="auth-card">
          {loggedIn ? (
            <>
              <nav className="marketplace-nav">
                <button type="button" className={page === "browse" || page === "details" ? "tab active" : "tab"} onClick={() => changePage("browse")}>Browse</button>
                <button type="button" className={page === "create" ? "tab active" : "tab"} onClick={() => changePage("create")}>Create Listing</button>
                <button type="button" className="text-button" onClick={logout}>Log out</button>
              </nav>

              {page === "browse" && (
                <section className="browse-section">
                  <div className="card-heading">
                    <h1>Browse listings</h1>
                    <p>Signed in as <strong>{userEmail}</strong></p>
                    <p>Find something useful on campus.</p>
                  </div>

                  {error && <p className="notice error" role="alert">{error}</p>}
                  {message && <p className="notice success" role="status">{message}</p>}

                  <div className="browse-controls">
                    <label className="search-box">
                      <span>Search</span>
                      <input
                        type="search"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search listings..."
                      />
                    </label>

                    <label className="category-filter">
                      <span>Category</span>
                      <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
                        <option value="all">All categories</option>
                        {categories.map((category) => (
                          <option key={category.id} value={String(category.id)}>{category.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="results-row">
                    <span>{filteredListings.length} listing{filteredListings.length === 1 ? "" : "s"} shown</span>
                    {(searchTerm || selectedCategory !== "all") && (
                      <button type="button" className="clear-filter-button" onClick={() => { setSearchTerm(""); setSelectedCategory("all"); }}>Clear filters</button>
                    )}
                  </div>

                  <div className="listing-grid">
                    {filteredListings.map((item) => (
                      <article className="listing-card" key={item.id}>
                        <button type="button" className="listing-card-button" onClick={() => openListingDetails(item.id)} aria-label={`View ${item.title}`}>
                          {item.imagePath ? (
                            <img className="listing-image" src={getImageUrl(item.imagePath)} alt={item.title} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                          ) : (
                            <div className="listing-image placeholder-image">No image</div>
                          )}

                          <div className="listing-details">
                            <div className="listing-title-row">
                              <h2>{item.title}</h2>
                              <span className="listing-arrow">→</span>
                            </div>
                            <p className="listing-price">${Number(item.price).toFixed(2)}</p>
                            <p className="listing-category">{item.categoryName || "Uncategorized"}</p>
                            <p className="listing-description">{item.description || "No description provided."}</p>
                          </div>
                        </button>
                      </article>
                    ))}
                  </div>

                  {filteredListings.length === 0 && !loadingListings && !error && (
                    <p className="empty-listings">No listings match your search or category.</p>
                  )}

                  {loadingListings && <p className="loading-message">Loading listings...</p>}

                  {hasMore && (
                    <button type="button" className="primary-button load-more-button" disabled={loadingListings} onClick={() => loadListings(listingPage + 1)}>
                      {loadingListings ? "Loading..." : "Load more listings"}
                    </button>
                  )}

                  {!hasMore && listings.length > 0 && <p className="end-message">You've reached the end of the listings.</p>}
                </section>
              )}

              {page === "details" && (
                <section className="details-section">
                  <button type="button" className="back-button" onClick={() => changePage("browse")}>← Back to listings</button>

                  {loadingDetails && <p className="loading-message">Loading listing details...</p>}
                  {error && <p className="notice error" role="alert">{error}</p>}

                  {!loadingDetails && selectedListing && (
                    <article className="details-card">
                      <div className="details-image-wrap">
                        {selectedListing.imagePath ? (
                          <img className="details-image" src={getImageUrl(selectedListing.imagePath)} alt={selectedListing.title} />
                        ) : (
                          <div className="details-image placeholder-image">No image</div>
                        )}
                      </div>

                      <div className="details-content">
                        <span className="detail-category">{selectedListing.categoryName || selectedListing.category?.name || "Uncategorized"}</span>
                        <h1>{selectedListing.title}</h1>
                        <p className="details-price">${Number(selectedListing.price).toFixed(2)}</p>

                        <div className="details-block">
                          <h2>Description</h2>
                          <p>{selectedListing.description || "No description provided."}</p>
                        </div>

                        {(selectedListing.ownerName || selectedListing.sellerName || selectedListing.ownerEmail) && (
                          <div className="seller-block">
                            <h2>Seller</h2>
                            <p>{selectedListing.ownerName || selectedListing.sellerName || "Student seller"}</p>
                            {selectedListing.ownerEmail && <p>{selectedListing.ownerEmail}</p>}
                          </div>
                        )}

                        <p className="detail-id">Listing ID: {selectedListing.id || selectedListingId}</p>
                      </div>
                    </article>
                  )}
                </section>
              )}

              {page === "create" && (
                <>
                  <div className="card-heading">
                    <h1>Create a listing</h1>
                    <p>Signed in as <strong>{userEmail}</strong></p>
                    <p>Give your item a second life on campus.</p>
                  </div>

                  <form onSubmit={handleCreateListing}>
                    <label className="form-field">
                      <span>Item name</span>
                      <input name="title" value={listing.title} onChange={updateListingField} placeholder="e.g. Biology textbook" maxLength={150} required />
                    </label>

                    <label className="form-field">
                      <span>Description</span>
                      <textarea name="description" value={listing.description} onChange={updateListingField} placeholder="Describe the item's condition and details" maxLength={2000} rows={4} required />
                    </label>

                    <label className="form-field">
                      <span>Price ($)</span>
                      <input name="price" type="number" value={listing.price} onChange={updateListingField} placeholder="0.00" min="0.01" step="0.01" required />
                    </label>

                    <label className="form-field">
                      <span>Category</span>
                      <select name="categoryId" value={listing.categoryId} onChange={updateListingField} required>
                        <option value="">Choose a category</option>
                        {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                      </select>
                    </label>

                    <label className="form-field">
                      <span>Item image (required)</span>
                      <input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={updateListingField} required />
                    </label>

                    {imagePreview && <div className="image-preview"><p>Image preview</p><img src={imagePreview} alt="Preview of your listing" /></div>}
                    {error && <p className="notice error" role="alert">{error}</p>}
                    {message && <p className="notice success" role="status">{message}</p>}

                    <button className="primary-button" type="submit" disabled={loading}>{loading ? "Creating listing..." : "Create listing"}</button>
                  </form>
                </>
              )}
            </>
          ) : (
            <>
              <div className="card-heading">
                <h1>Your campus marketplace starts here.</h1>
                <p>{page === "register" ? "Create an account to join your campus community." : "Log in to your student marketplace."}</p>
              </div>

              <div className="tabs">
                <button type="button" className={page === "login" ? "tab active" : "tab"} onClick={() => changePage("login")}>Log in</button>
                <button type="button" className={page === "register" ? "tab active" : "tab"} onClick={() => changePage("register")}>Register</button>
              </div>

              <form onSubmit={handleSubmit}>
                {page === "register" && (
                  <label className="form-field"><span>Full name</span><input name="name" value={form.name} onChange={updateField} placeholder="Your full name" autoComplete="name" required /></label>
                )}

                <label className="form-field"><span>Email</span><input name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" autoComplete="email" required /></label>
                <label className="form-field"><span>Password</span><input name="password" type="password" value={form.password} onChange={updateField} placeholder={page === "register" ? "At least 8 characters" : "Enter your password"} autoComplete={page === "register" ? "new-password" : "current-password"} minLength={page === "register" ? 8 : undefined} required /></label>

                {error && <p className="notice error" role="alert">{error}</p>}
                {message && <p className="notice success" role="status">{message}</p>}

                <button className="primary-button" type="submit" disabled={loading}>
                  {loading ? "Please wait..." : page === "register" ? "Create account" : "Log in"}
                  {!loading && <span aria-hidden="true"> →</span>}
                </button>
              </form>

              <p className="switch-prompt">
                {page === "login" ? "New to Swap Shop?" : "Already have an account?"}{" "}
                <button type="button" className="text-button" onClick={() => changePage(page === "login" ? "register" : "login")}>{page === "login" ? "Register" : "Log in"}</button>
              </p>
            </>
          )}
        </section>

        <footer className="page-footer">Made for your campus community.</footer>
      </section>
    </main>
  );
}

export default App;
