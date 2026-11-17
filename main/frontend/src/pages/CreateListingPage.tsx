import { useNavigate } from "react-router";
import { createListing } from "../api.ts";
import { ListingForm } from "../components/ListingForm.tsx";

export function CreateListingPage() {
  const navigate = useNavigate();

  return (
    <section className="form-section">
      <div className="card-heading">
        <h1>Sell an item</h1>
        <p>Give your item a second life on campus.</p>
      </div>

      <ListingForm
        initial={{ title: "", description: "", price: "", categoryId: "", image: null }}
        imageRequired
        submitLabel="Create listing"
        submittingLabel="Creating listing..."
        onSubmit={async (input) => {
          const created = await createListing(input);
          navigate(`/listings/${created.id}`, {
            replace: true,
            state: { message: "Your listing was created successfully!" },
          });
        }}
      />
    </section>
  );
}
