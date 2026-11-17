import { useEffect, useState } from "react";
import { errorMessage, getCategories } from "./api.ts";
import type { Category } from "./types.ts";

/** Loads categories from GET /api/categories once per component. */
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCategories()
      .then((data) => !cancelled && setCategories(data))
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load categories.")));
    return () => {
      cancelled = true;
    };
  }, []);

  return { categories, error };
}
