import { supabase } from "./supabase";
import type { Category, Product, ProductVariant, Deal, StoreConfig } from "./types";

/**
 * Get store configuration by slug
 */
export async function getStoreConfig(
  slug: string
): Promise<StoreConfig | null> {
  try {
    const { data, error } = await supabase
      .from("website_configurations")
      .select("*")
      .eq("store_slug", slug)
      .maybeSingle();

    if (error) {
      console.error("Error fetching store config:", error);
      return null;
    }

    return data as StoreConfig;
  } catch (err) {
    console.error("Failed to load store configuration:", err);
    return null;
  }
}

/**
 * Get categories for a store by user_id
 */
export async function getCategories(
  userId: string,
  menuId?: string
): Promise<Category[]> {
  try {
    let query = supabase
      .from("categories")
      .select(
        `
        *,
        products:products(count)
      `
      )
      .eq("user_id", userId)
      .eq("enable_for_web", true)
      .order("sort_order", { ascending: true });

    if (menuId) {
      query = query.eq("menu_id", menuId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching categories:", error);
      return [];
    }

    return (data || []).map((category: Record<string, unknown>) => ({
      ...category,
      product_count:
        Array.isArray(category.products) && category.products.length > 0
          ? (category.products[0] as { count: number }).count
          : 0,
    })) as Category[];
  } catch (err) {
    console.error("Failed to load categories:", err);
    return [];
  }
}

/**
 * Get products for a store by user_id, optionally filtered by category
 */
export async function getProducts(
  userId: string,
  categoryId?: string
): Promise<Product[]> {
  try {
    let query = supabase
      .from("products")
      .select("*")
      .eq("user_id", userId)
      .eq("is_active", true)
      .eq("enable_for_web", true)
      .order("created_at", { ascending: false });

    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching products:", error);
      return [];
    }

    return (data || []) as Product[];
  } catch (err) {
    console.error("Failed to load products:", err);
    return [];
  }
}

/**
 * Get product variants for a specific product
 */
export async function getProductVariants(
  productId: string
): Promise<ProductVariant[]> {
  try {
    const { data, error } = await supabase
      .from("product_variants")
      .select("*")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("Error fetching product variants:", error);
      return [];
    }

    return (data || []) as ProductVariant[];
  } catch (err) {
    console.error("Failed to load product variants:", err);
    return [];
  }
}

/**
 * Get active deals for a store by user_id
 */
export async function getDeals(userId: string): Promise<Deal[]> {
  try {
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from("deals")
      .select(
        `
        *,
        deal_products (*)
      `
      )
      .eq("user_id", userId)
      .eq("is_active", true)
      .eq("enable_for_web", true)
      .or(`start_date.is.null,start_date.lte.${now}`)
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("Error fetching deals:", error);
      return [];
    }

    return (data || []) as Deal[];
  } catch (err) {
    console.error("Failed to load deals:", err);
    return [];
  }
}

/**
 * Get ALL categories (no user_id filter) — fallback when store config is unavailable
 */
export async function getAllCategories(): Promise<Category[]> {
  try {
    const { data, error } = await supabase
      .from("categories")
      .select(
        `
        *,
        products:products(count)
      `
      )
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("Error fetching all categories:", error);
      return [];
    }

    return (data || []).map((category: Record<string, unknown>) => ({
      ...category,
      product_count:
        Array.isArray(category.products) && category.products.length > 0
          ? (category.products[0] as { count: number }).count
          : 0,
    })) as Category[];
  } catch (err) {
    console.error("Failed to load categories:", err);
    return [];
  }
}

/**
 * Get ALL active products (no user_id filter) — fallback when store config is unavailable
 */
export async function getAllProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching all products:", error);
      return [];
    }

    return (data || []) as Product[];
  } catch (err) {
    console.error("Failed to load products:", err);
    return [];
  }
}

/**
 * Fetch customer orders
 */
export async function getCustomerOrders(customerId: string) {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
        *,
        order_items (*)
      `
      )
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Error fetching customer orders:", error);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error("Failed to load customer orders:", err);
    return [];
  }
}
