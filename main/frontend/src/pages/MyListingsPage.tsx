import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { deleteListing, errorMessage, formatPrice, getMyListings, setListingSold } from "../api.ts";
import { ListingImage } from "../components/ListingCard.tsx";
import { ErrorNotice, SuccessNotice } from "../components/Notice.tsx";
import type { Listing } from "../types.ts";

export function MyListingsPage() {
  const location = useLocation();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState((location.state as { message?: string } | null)?.message ?? "");
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyListings()
      .then((data) => !cancelled && setListings(data))
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load your listings.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleSold(listing: Listing) {
    setBusyId(listing.id);
    setError("");
    setMessage("");
    try {
      const updated = await setListingSold(listing.id, listing.status !== "SOLD");
      setListings((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      setMessage(updated.status === "SOLD" ? `"${updated.title}" marked as sold.` : `"${updated.title}" is available again.`);
    } catch (err) {
      setError(errorMessage(err, "Could not update the listing."));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(listing: Listing) {
    if (!window.confirm(`Delete "${listing.title}"? This cannot be undone.`)) return;
    setBusyId(listing.id);
    setError("");
    setMessage("");
    try {
      await deleteListing(listing.id);
      setListings((previous) => previous.filter((item) => item.id !== listing.id));
      setMessage(`"${listing.title}" deleted.`);
    } catch (err) {
      setError(errorMessage(err, "Could not delete the listing."));
    } finally {
      setBusyId(null);
    }
  }

  const available = listings.filter((item) => item.status === "AVAILABLE").length;

  return (
    <section className="browse-section">
      <div className="card-heading heading-with-action">
        <div>
          <h1>My listings</h1>
          <p>
            {loading
              ? "Loading..."
              : `${listings.length} listing${listings.length === 1 ? "" : "s"} · ${available} available · ${listings.length - available} sold`}
          </p>
        </div>
        <Link to="/listings/new" className="primary-button compact">+ Sell an item</Link>
      </div>

      <ErrorNotice message={error} />
      <SuccessNotice message={message} />

      {!loading && listings.length === 0 && !error && (
        <p className="empty-listings">
          You haven't listed anything yet. <Link to="/listings/new" className="text-button">Create your first listing</Link>
        </p>
      )}

      <ul className="my-listings">
        {listings.map((listing) => (
          <li key={listing.id} className={listing.status === "SOLD" ? "my-listing sold" : "my-listing"}>
            <Link to={`/listings/${listing.id}`} className="my-listing-thumb" aria-label={`View ${listing.title}`}>
              <ListingImage listing={listing} className="my-listing-image" />
            </Link>

            <div className="my-listing-info">
              <Link to={`/listings/${listing.id}`} className="my-listing-title">{listing.title}</Link>
              <p>
                <span className="listing-price">{formatPrice(listing.price)}</span>
                <span className="listing-category">{listing.categoryName}</span>
                <span className={listing.status === "SOLD" ? "status-badge sold" : "status-badge available"}>
                  {listing.status === "SOLD" ? "Sold" : "Available"}
                </span>
              </p>
            </div>

            <div className="owner-actions">
              <Link to={`/listings/${listing.id}/edit`} className="secondary-button">Edit</Link>
              <button type="button" className="secondary-button" onClick={() => toggleSold(listing)} disabled={busyId === listing.id}>
                {listing.status === "SOLD" ? "Mark available" : "Mark sold"}
              </button>
              <button type="button" className="danger-button" onClick={() => remove(listing)} disabled={busyId === listing.id}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
