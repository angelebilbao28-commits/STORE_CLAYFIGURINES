import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { fetchCategories, fetchProducts, fetchPublicSettings } from "../api/catalog";
import { customizationChoices, resolveProductImageByName, setStoreCurrency } from "../utils/format";

const DEFAULT_SETTINGS = {
  organizationName: "Clay Figurines",
  logoUrl: null,
  email: "",
  contactNumber: "",
  address: "",
  location: "",
  currencyCode: "PHP",
  vatRate: 0.12,
  pricesIncludeVat: true,
  shippingFee: 0,
  gcashAccountName: "",
  gcashNumber: "",
  gcashQrUrl: null,
};

const CatalogContext = createContext({
  products: [],
  categories: [],
  storeSettings: DEFAULT_SETTINGS,
  loading: true,
  error: "",
  reload: () => {},
});

export function CatalogProvider({ children }) {
  const [catalog, setCatalog] = useState({
    products: [],
    categories: [],
    storeSettings: DEFAULT_SETTINGS,
    loading: true,
    error: "",
  });

  const loadCatalog = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setCatalog((current) => ({ ...current, loading: true, error: "" }));
    }
    try {
      const [productsData, categoriesData, publicSettings] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
        fetchPublicSettings().catch(() => DEFAULT_SETTINGS),
      ]);

      const mergedSettings = {
        ...DEFAULT_SETTINGS,
        ...(publicSettings || {}),
      };
      setStoreCurrency(mergedSettings.currencyCode || "PHP");

      const normalizedProducts = productsData.map((product) => ({
        ...product,
        id: String(product.id),
        price: Number(product.price),
        stockQuantity: Math.max(0, Number(product.stockQuantity ?? 0)),
        soldCount: Number(product.soldCount ?? 0),
        isAvailable: Number(product.stockQuantity ?? 0) > 0 && product.status !== "Out of Stock",
        isNewArrival: Boolean(product.isNewArrival),
        image: product.imageRemoved
          ? ""
          : product.imageUrl || resolveProductImageByName(product.name),
        choice: customizationChoices[product.name],
      }));

      const categoryNames = categoriesData
        .map((category) => String(category.name || ""))
        .filter(Boolean);

      setCatalog({
        products: normalizedProducts,
        categories: categoryNames,
        storeSettings: mergedSettings,
        loading: false,
        error: "",
      });
    } catch (error) {
      if (!silent) {
        setCatalog({
          products: [],
          categories: [],
          storeSettings: DEFAULT_SETTINGS,
          loading: false,
          error: error?.message || "Unable to load the catalog. Make sure the backend server is running.",
        });
      }
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    const onFocus = () => {
      loadCatalog({ silent: true });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadCatalog]);

  return (
    <CatalogContext.Provider value={{ ...catalog, reload: loadCatalog }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  return useContext(CatalogContext);
}

export default CatalogProvider;
