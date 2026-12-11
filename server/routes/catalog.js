import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase.js";
import { CUSTOM_ORDER_CATEGORIES } from "../utils/validation.js";

const router = Router();

// GET /api/categories — active categories only
router.get("/categories", async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("category_id, category_name, description, is_active, created_at")
      .eq("is_active", true)
      .order("category_id", { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message || "Unable to load categories." });
    }

    const categories = (data || []).map((row) => ({
      id: String(row.category_id),
      name: String(row.category_name),
      description: String(row.description || ""),
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
    }));

    return res.json({ categories });
  } catch (err) {
    return next(err);
  }
});

// GET /api/products — products with category name and "Custom Order Only" logic
router.get("/products", async (req, res, next) => {
  try {
    const [productsResult, categoriesResult] = await Promise.all([
      supabaseAdmin
        .from("products")
        .select("product_id, category_id, product_name, description, price, is_available, created_at, updated_at")
        .order("product_id", { ascending: true }),
      supabaseAdmin
        .from("categories")
        .select("category_id, category_name, is_active")
        .eq("is_active", true)
        .order("category_id", { ascending: true }),
    ]);

    if (productsResult.error) {
      return res.status(500).json({ error: productsResult.error.message || "Unable to load products." });
    }
    if (categoriesResult.error) {
      return res.status(500).json({ error: categoriesResult.error.message || "Unable to load categories." });
    }

    const categoryMap = new Map(
      (categoriesResult.data || []).map((cat) => [String(cat.category_id), String(cat.category_name)])
    );

    let products = (productsResult.data || []).map((row) => {
      const category = categoryMap.get(String(row.category_id)) || "Uncategorized";
      const isCustomOrder = CUSTOM_ORDER_CATEGORIES.has(category);
      const status = isCustomOrder
        ? "Custom Order Only"
        : row.is_available
          ? "In Stock"
          : "Out of Stock";

      return {
        id: String(row.product_id),
        categoryId: String(row.category_id),
        name: String(row.product_name),
        category,
        description: String(row.description || ""),
        price: Number(row.price),
        isAvailable: Boolean(row.is_available),
        status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });

    const categoryFilter = typeof req.query.category === "string" ? req.query.category.trim() : "";
    if (categoryFilter && categoryFilter !== "All Items") {
      products = products.filter((p) => p.category.toLowerCase() === categoryFilter.toLowerCase());
    }

    const searchFilter = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
    if (searchFilter) {
      products = products.filter((p) =>
        `${p.name} ${p.category} ${p.description} ${p.status === "Custom Order Only" ? "custom" : ""}`
          .toLowerCase()
          .includes(searchFilter)
      );
    }

    return res.json({ products });
  } catch (err) {
    return next(err);
  }
});

export default router;
