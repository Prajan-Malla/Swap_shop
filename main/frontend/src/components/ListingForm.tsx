import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useCategories } from "../useCategories.ts";
import type { ListingInput } from "../types.ts";
import { ErrorNotice } from "./Notice.tsx";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface Props {
  initial: ListingInput;
  /** Shown when editing, so the seller sees the image that will be kept. */
  currentImageUrl?: string;
  imageRequired: boolean;
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (input: ListingInput) => Promise<void>;
  onCancel?: () => void;
}

/** Shared create / edit form with client-side checks that mirror the backend rules. */
export function ListingForm({
  initial,
  currentImageUrl,
  imageRequired,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}: Props) {
  const { categories, error: categoryError } = useCategories();
  const [values, setValues] = useState<ListingInput>(initial);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Free the preview's object URL when it changes or the form unmounts.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function update(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  function updateImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError("");

    if (file && !ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed.");
      event.target.value = "";
      return;
    }
    if (file && file.size > MAX_IMAGE_BYTES) {
      setError("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setValues((previous) => ({ ...previous, image: file }));
    setPreview(file ? URL.createObjectURL(file) : "");
  }

  function validate(): string {
    if (!values.title.trim()) return "Please enter an item name.";
    if (!values.description.trim()) return "Please add a description.";
    const price = Number(values.price);
    if (!values.price || Number.isNaN(price) || price <= 0) return "Price must be greater than zero.";
    if (!/^\d+(\.\d{1,2})?$/.test(values.price.trim())) return "Price can have at most 2 decimal places.";
    if (!values.categoryId) return "Please choose a category.";
    if (imageRequired && !values.image) return "Please select an image for your item.";
    return "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  const shownImage = preview || currentImageUrl;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label className="form-field">
        <span>Item name</span>
        <input name="title" value={values.title} onChange={update} placeholder="e.g. Biology textbook" maxLength={150} required />
      </label>

      <label className="form-field">
        <span>Description</span>
        <textarea
          name="description"
          value={values.description}
          onChange={update}
          placeholder="Describe the item's condition and details"
          maxLength={2000}
          rows={4}
          required
        />
        <small className="field-hint">{values.description.length}/2000</small>
      </label>

      <div className="form-row">
        <label className="form-field">
          <span>Price ($)</span>
          <input name="price" type="number" inputMode="decimal" value={values.price} onChange={update} placeholder="0.00" min="0.01" step="0.01" required />
        </label>

        <label className="form-field">
          <span>Category</span>
          <select name="categoryId" value={values.categoryId} onChange={update} required>
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
        </label>
      </div>
      <ErrorNotice message={categoryError} />

      <label className="form-field">
        <span>{imageRequired ? "Item image (required)" : "Replace image (optional)"}</span>
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={updateImage} />
        <small className="field-hint">JPEG, PNG or WebP, up to 5 MB.</small>
      </label>

      {shownImage && (
        <div className="image-preview">
          <p className="field-hint">{preview ? "New image preview" : "Current image"}</p>
          <img src={shownImage} alt="Listing preview" />
        </div>
      )}

      <ErrorNotice message={error} />

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="secondary-button" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
