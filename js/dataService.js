(function () {
  const STORAGE_KEY = "techstock_products_v1";
  const SESSION_KEY = "techstock_admin_session";
  const DATA_URL = "data/products.json";
  const API_URL = "api/products";
  const UPLOAD_URL = "api/upload";
  const FALLBACK_IMAGE = "img/products/default.svg";
  const WHATSAPP_NUMBER = "595981000000";

  const categories = [
    "Celulares Samsung",
    "Teclados mecanicos",
    "Mouse gamer",
    "Monitores",
    "Soportes para monitor",
    "Adaptadores",
    "Notebooks",
    "SSD",
    "RAM",
    "Auriculares",
    "Consolas",
    "Accesorios"
  ];

  const formatCurrency = (value) => `G. ${new Intl.NumberFormat("es-PY", {
    maximumFractionDigits: 0
  }).format(Number(value || 0))}`;

  const normalize = (value) => String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  const getProfit = (product) => Number(product.precio_venta || 0) - Number(product.precio_compra || 0);

  const getMainImage = (product) => {
    const images = Array.isArray(product.imagenes) ? product.imagenes : [];
    return images[0] || product.imagen || FALLBACK_IMAGE;
  };

  const sanitizeProduct = (product) => ({
    id: Number(product.id || Date.now()),
    nombre: product.nombre || "Producto sin nombre",
    categoria: product.categoria || "Accesorios",
    marca: product.marca || "Generico",
    descripcion: product.descripcion || "",
    precio_compra: Number(product.precio_compra || 0),
    precio_venta: Number(product.precio_venta || 0),
    stock: Number(product.stock || 0),
    estado: product.estado || (Number(product.stock || 0) <= 2 ? "Bajo stock" : "Disponible"),
    fecha_ingreso: product.fecha_ingreso || new Date().toISOString().slice(0, 10),
    sku: product.sku || `SKU-${Date.now()}`,
    proveedor: product.proveedor || "",
    garantia: product.garantia || "",
    imagenes: Array.isArray(product.imagenes)
      ? product.imagenes.filter(Boolean)
      : String(product.imagenes || product.imagen || "").split(",").map((item) => item.trim()).filter(Boolean)
  });

  async function loadProducts() {
    try {
      const apiResponse = await fetch(API_URL, { cache: "no-store" });
      if (apiResponse.ok) {
        const products = (await apiResponse.json()).map(sanitizeProduct);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
        return products;
      }
    } catch (error) {
      // Static mode fallback: useful when the app is opened without the backend.
    }

    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error("No se pudo cargar data/products.json");
    const products = (await response.json()).map(sanitizeProduct);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    return products;
  }

  async function saveProducts(products) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products.map(sanitizeProduct)));
  }

  function resetProducts() {
    localStorage.removeItem(STORAGE_KEY);
  }

  async function createProduct(product) {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sanitizeProduct(product))
    });
    if (!response.ok) throw new Error("No se pudo crear el producto");
    return sanitizeProduct(await response.json());
  }

  async function updateProduct(id, product) {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sanitizeProduct({ ...product, id }))
    });
    if (!response.ok) throw new Error("No se pudo actualizar el producto");
    return sanitizeProduct(await response.json());
  }

  async function deleteProduct(id) {
    const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error("No se pudo eliminar el producto");
    return true;
  }

  async function uploadImages(files) {
    if (!files || !files.length) return [];
    const formData = new FormData();
    [...files].forEach((file) => formData.append("images", file));
    const response = await fetch(UPLOAD_URL, { method: "POST", body: formData });
    if (!response.ok) throw new Error("No se pudieron subir las imagenes");
    const data = await response.json();
    return Array.isArray(data.files) ? data.files : [];
  }

  function fillSelect(select, values, allLabel) {
    if (!select) return;
    const unique = [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
    select.innerHTML = [`<option value="">${allLabel}</option>`, ...unique.map((value) => `<option value="${value}">${value}</option>`)].join("");
  }

  function filterProducts(products, state) {
    const query = normalize(state.query);
    let result = products.filter((product) => {
      const text = normalize([product.nombre, product.marca, product.categoria, product.sku, product.descripcion].join(" "));
      const matchQuery = !query || text.includes(query);
      const matchCategory = !state.category || product.categoria === state.category;
      const matchBrand = !state.brand || product.marca === state.brand;
      return matchQuery && matchCategory && matchBrand;
    });

    const sorters = {
      recent: (a, b) => new Date(b.fecha_ingreso) - new Date(a.fecha_ingreso),
      priceAsc: (a, b) => a.precio_venta - b.precio_venta,
      priceDesc: (a, b) => b.precio_venta - a.precio_venta,
      stockAsc: (a, b) => a.stock - b.stock,
      stockDesc: (a, b) => b.stock - a.stock,
      profitDesc: (a, b) => getProfit(b) - getProfit(a)
    };
    return result.sort(sorters[state.sort] || sorters.recent);
  }

  function whatsappUrl(product) {
    const message = `Hola, me interesa este producto:\n${product.nombre}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char]));
  }

  window.TechStock = {
    categories,
    fallbackImage: FALLBACK_IMAGE,
    sessionKey: SESSION_KEY,
    whatsappNumber: WHATSAPP_NUMBER,
    formatCurrency,
    normalize,
    getProfit,
    getMainImage,
    sanitizeProduct,
    loadProducts,
    saveProducts,
    resetProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    uploadImages,
    fillSelect,
    filterProducts,
    whatsappUrl,
    escapeHtml
  };
})();
