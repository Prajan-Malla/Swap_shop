import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ApiError, deleteListing, errorMessage, formatPrice, getListing, setListingSold } from "../api.ts";
import { ListingImage } from "../components/ListingCard.tsx";
import { ErrorNotice, SuccessNotice } from "../components/Notice.tsx";
import type { Listing } from "../types.ts";

export function ListingDetailsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const flash = (location.state as { message?: string } | null)?.message ?? "";

  // Result of the last load, tagged with the id it belongs to.
  const [loaded, setLoaded] = useState<{ id: string; notFound: boolean }>();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loading = loaded?.id !== id;
  const notFound = !loading && loaded.notFound;

  useEffect(() => {
    let cancelled = false;

    getListing(id)
      .then((data) => {
        if (cancelled) return;
        setListing(data);
        setError("");
        setLoaded({ id, notFound: false });
      })
      .catch((err) => {
        if (cancelled) return;
        const missing = err instanceof ApiError && (err.status === 404 || err.status === 400);
        setListing(null);
        setError(missing ? "" : errorMessage(err, "Could not load listing details."));
        setLoaded({ id, notFound: missing });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function toggleSold() {
    if (!listing) return;
    setBusy(true);
    setError("");
    try {
      setListing(await setListingSold(listing.id, listing.status !== "SOLD"));
    } catch (err) {
      setError(errorMessage(err, "Could not update the listing."));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!listing || !window.confirm(`Delete "${listing.title}"? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    try {
      await deleteListing(listing.id);
      navigate("/my-listings", { replace: true, state: { message: "Listing deleted." } });
    } catch (err) {
      setError(errorMessage(err, "Could not delete the listing."));
      setBusy(false);
    }
  }

  function goBack() {
    // Return to the previous page (keeps search filters) or Browse if opened directly.
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/");
  }

  return (
    <section className="details-section">
      <button type="button" className="back-button" onClick={goBack}>← Back</button>

      {loading && <p className="loading-message">Loading listing details...</p>}
      <ErrorNotice message={error} />

      {notFound && (
        <div className="empty-state">
          <h1>Listing not found</h1>
          <p className="muted">It may have been deleted by the seller.</p>
          <Link to="/" className="text-button">Browse listings</Link>
        </div>
      )}

      {!loading && listing && (
        <article className="details-card">
          <div className="details-image-wrap">
            <ListingImage listing={listing} className="details-image" />
          </div>

          <div className="details-content">
            <div className="badge-row">
              <span className="detail-category">{listing.categoryName}</span>
              {listing.status === "SOLD" && <span className="status-badge sold">Sold</span>}
            </div>
            <h1>{listing.title}</h1>
            <p className="details-price">{formatPrice(listing.price)}</p>

            <SuccessNotice message={flash} />

            <div className="details-block">
              <h2>Description</h2>
              <p className="preserve-lines">{listing.description}</p>
            </div>

            {listing.ownedByCurrentUser ? (
              <div className="seller-block">
                <h2>This is your listing</h2>
                <div className="owner-actions">
                  <Link to={`/listings/${listing.id}/edit`} className="secondary-button">Edit</Link>
                  <button type="button" className="secondary-button" onClick={toggleSold} disabled={busy}>
                    {listing.status === "SOLD" ? "Mark as available" : "Mark as sold"}
                  </button>
                  <button type="button" className="danger-button" onClick={handleDelete} disabled={busy}>
                    Delete
                  </button>
                </div>
              </div>
            ) : (
              <div className="seller-block">
                <h2>Seller</h2>
                <p>{listing.ownerName}</p>
                {listing.ownerEmail && listing.status !== "SOLD" && (
                  <a
                    className="primary-button contact-button"
                    href={`mailto:${listing.ownerEmail}?subject=${encodeURIComponent(`Swap Shop: ${listing.title}`)}`}
                  >
                    Email seller
                  </a>
                )}
              </div>
            )}

            <p className="detail-id">
              Listing #{listing.id} · Posted {new Date(listing.createdAt).toLocaleDateString()}
            </p>
          </div>
        </article>
      )}
    </section>
  );
}
