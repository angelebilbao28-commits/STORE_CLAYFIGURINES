import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireAuth } from "../middleware/auth.js";
import {
  CUSTOM_ORDER_CATEGORIES,
  generateOrderNumber,
  mapOrderRow,
  normalizeOrderNumberParam,
  validateOrderPayload,
} from "../utils/validation.js";

const router = Router();

// Every order endpoint requires an authenticated customer
router.use(requireAuth);

// POST /api/orders — creates order + order_items with server-computed totals
router.post("/", async (req, res, next) => {
  try {
    const { errors, data: orderInput } = validateOrderPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    const uniqueProductIds = [...new Set(orderInput.items.map((item) => item.productId))];

    const [productsResult, categoriesResult] = await Promise.all([
      supabaseAdmin
        .from("products")
        .select("product_id, category_id, product_name, price, is_available")
        .in("product_id", uniqueProductIds),
      supabaseAdmin
        .from("categories")
        .select("category_id, category_name")
        .eq("is_active", true),
    ]);

    if (productsResult.error) {
      return res.status(500).json({ error: productsResult.error.message || "Unable to verify products." });
    }
    if (categoriesResult.error) {
      return res.status(500).json({ error: categoriesResult.error.message || "Unable to verify categories." });
    }

    const categoryMap = new Map(
      (categoriesResult.data || []).map((cat) => [String(cat.category_id), String(cat.category_name)])
    );
    const productMap = new Map(
      (productsResult.data || []).map((prod) => [String(prod.product_id), prod])
    );

    const verifiedItems = [];
    let subtotal = 0;

    for (const item of orderInput.items) {
      const dbProduct = productMap.get(item.productId);
      if (!dbProduct) {
        return res.status(400).json({
          error: `Product #${item.productId} could not be found. Please refresh your cart.`,
        });
      }

      const categoryName = categoryMap.get(String(dbProduct.category_id)) || "";
      const isCustomOrder = CUSTOM_ORDER_CATEGORIES.has(categoryName);

      if (!isCustomOrder && !dbProduct.is_available) {
        return res.status(400).json({
          error: `"${dbProduct.product_name}" is currently out of stock.`,
        });
      }

      const unitPrice = Number(dbProduct.price);
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return res.status(500).json({
          error: `Invalid catalog price for "${dbProduct.product_name}".`,
        });
      }

      subtotal += unitPrice * item.quantity;
      verifiedItems.push({
        product_id: String(dbProduct.product_id),
        product_name: String(dbProduct.product_name),
        unit_price: Number(unitPrice.toFixed(2)),
        quantity: item.quantity,
        customization: item.customization,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const shipping = 0;
    const discount = 0;
    const totalAmount = Number(Math.max(0, subtotal + shipping - discount).toFixed(2));

    // Insert order with retry in the unlikely event of an order_number collision
    let orderRow = null;
    let lastOrderError = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const orderNumber = generateOrderNumber();
      const { data, error } = await supabaseAdmin
        .from("orders")
        .insert({
          user_id: req.user.id,
          order_number: orderNumber,
          status: "Pending",
          customer_name: orderInput.customerName,
          customer_email: orderInput.customerEmail,
          customer_mobile: orderInput.customerMobile,
          delivery_address: orderInput.deliveryAddress,
          barangay: orderInput.barangay,
          city: orderInput.city,
          province: orderInput.province,
          postal_code: orderInput.postalCode,
          delivery_instructions: orderInput.deliveryInstructions,
          payment_method: orderInput.paymentMethod,
          payment_reference: orderInput.paymentReference,
          subtotal,
          shipping,
          discount,
          total_amount: totalAmount,
        })
        .select()
        .single();

      if (!error && data) {
        orderRow = data;
        break;
      }
      lastOrderError = error;
      if (error?.code !== "23505") break;
    }

    if (!orderRow) {
      return res.status(500).json({
        error: lastOrderError?.message || "Unable to save your order. Please try again.",
      });
    }

    const { data: itemRows, error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(
        verifiedItems.map((item) => ({
          order_id: orderRow.order_id,
          ...item,
        }))
      )
      .select();

    if (itemsError) {
      // Roll back the order header so no orphan order remains
      await supabaseAdmin.from("orders").delete().eq("order_id", orderRow.order_id);
      return res.status(500).json({
        error: itemsError.message || "Unable to save order items. Please try again.",
      });
    }

    const order = mapOrderRow({ ...orderRow, order_items: itemRows || [] });
    return res.status(201).json({ order });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders — only the logged-in customer's own orders
router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message || "Unable to load your orders." });
    }

    const orders = (data || []).map(mapOrderRow);
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:orderNumber/receipt — customer's own order receipt from database
router.get("/:orderNumber/receipt", async (req, res, next) => {
  try {
    const orderNumber = normalizeOrderNumberParam(req.params.orderNumber);
    if (!orderNumber) {
      return res.status(400).json({ error: "Invalid order number." });
    }

    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", req.user.id)
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message || "Unable to load receipt." });
    }
    if (!data) {
      return res.status(404).json({ error: "Receipt not found for this account." });
    }

    const mapped = mapOrderRow(data);
    return res.json({
      receipt: {
        ...mapped,
        store: {
          name: "MINILIKHA",
          subtitle: "Clay Figurines — Handmade with Heart",
          thankYouNote: "Thank you for supporting our handmade pieces.",
        },
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:orderNumber — single order belonging to the logged-in customer
router.get("/:orderNumber", async (req, res, next) => {
  try {
    const orderNumber = normalizeOrderNumberParam(req.params.orderNumber);
    if (!orderNumber) {
      return res.status(400).json({ error: "Invalid order number." });
    }

    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", req.user.id)
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message || "Unable to load order." });
    }
    if (!data) {
      return res.status(404).json({ error: "Order not found." });
    }

    return res.json({ order: mapOrderRow(data) });
  } catch (err) {
    return next(err);
  }
});

export default router;
