import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { errorMessage, getListing, imageUrl, updateListing } from "../api.ts";
import { ListingForm } from "../components/ListingForm.tsx";
import { ErrorNotice } from "../components/Notice.tsx";
import type { Listing } from "../types.ts";

export function EditListingPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getListing(id)
      .then((data) => !cancelled && setListing(data))
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load this listing.")));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <section className="form-section">
        <ErrorNotice message={error} />
        <p><Link to="/my-listings" className="text-button">Back to my listings</Link></p>
      </section>
    );
  }

  if (!listing) {
    return <p className="loading-message">Loading listing...</p>;
  }

  // The server enforces ownership too; this just avoids showing a form that will fail.
  if (!listing.ownedByCurrentUser) {
    return (
      <section className="form-section">
        <ErrorNotice message="You can only edit your own listings." />
        <p><Link to={`/listings/${listing.id}`} className="text-button">View listing</Link></p>
      </section>
    );
  }

  return (
    <section className="form-section">
      <div className="card-heading">
        <h1>Edit listing</h1>
        <p>Update the details buyers see.</p>
      </div>

      <ListingForm
        initial={{
          title: listing.title,
          description: listing.description,
          price: String(listing.price),
          categoryId: String(listing.categoryId),
          image: null,
        }}
        currentImageUrl={imageUrl(listing.imagePath)}
        imageRequired={false}
        submitLabel="Save changes"
        submittingLabel="Saving..."
        onCancel={() => navigate(`/listings/${listing.id}`)}
        onSubmit={async (input) => {
          await updateListing(listing.id, input);
          navigate(`/listings/${listing.id}`, { replace: true, state: { message: "Changes saved." } });
        }}
      />
    </section>
  );
}
