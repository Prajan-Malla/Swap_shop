import { useState } from "react";
import { Link } from "react-router";
import { formatPrice, imageUrl } from "../api.ts";
import type { Listing } from "../types.ts";

export function ListingImage({ listing, className }: { listing: Listing; className: string }) {
  const [failed, setFailed] = useState(false);

  if (!listing.imagePath || failed) {
    return <div className={`${className} placeholder-image`}>No image</div>;
  }

  return (
    <img
      className={className}
      src={imageUrl(listing.imagePath)}
      alt={listing.title}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="listing-card">
      <Link to={`/listings/${listing.id}`} className="listing-card-button" aria-label={`View ${listing.title}`}>
        <ListingImage listing={listing} className="listing-image" />

        <div className="listing-details">
          <div className="listing-title-row">
            <h2>{listing.title}</h2>
            <span className="listing-arrow" aria-hidden="true">→</span>
          </div>
          <p className="listing-price">{formatPrice(listing.price)}</p>
          <p className="listing-category">{listing.categoryName}</p>
          {listing.ownedByCurrentUser && <p className="listing-category yours">Yours</p>}
          <p className="listing-description">{listing.description}</p>
        </div>
      </Link>
    </article>
  );
}
