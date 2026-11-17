export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Category {
  id: number;
  name: string;
}

export type ListingStatus = "AVAILABLE" | "SOLD";

export interface Listing {
  id: number;
  title: string;
  description: string;
  price: number;
  categoryId: number;
  categoryName: string;
  imagePath: string;
  status: ListingStatus;
  ownerId: number;
  ownerName: string;
  /** Only present on the details endpoint and "My listings". */
  ownerEmail: string | null;
  ownedByCurrentUser: boolean;
  createdAt: string;
}

export interface ListingPage {
  listings: Listing[];
  currentPage: number;
  hasMore: boolean;
  totalCount: number;
}

/** Fields sent when creating or editing a listing. */
export interface ListingInput {
  title: string;
  description: string;
  price: string;
  categoryId: string;
  /** Required on create; optional on edit (keeps the current image). */
  image: File | null;
}
