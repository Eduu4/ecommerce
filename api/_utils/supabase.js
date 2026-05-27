const { createClient } = require("@supabase/supabase-js");

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

function sendJson(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function sanitizeText(value, fallback = "") {
  return String(value || fallback).trim();
}

function sanitizeProduct(product) {
  const id = Number(product.id || 0) || undefined;
  const stock = Number(product.stock || 0);
  const images = Array.isArray(product.imagenes)
    ? product.imagenes
    : String(product.imagenes || product.imagen || "").split(",");

  return {
    ...(id ? { id } : {}),
    nombre: sanitizeText(product.nombre, "Producto sin nombre"),
    categoria: sanitizeText(product.categoria, "Accesorios"),
    marca: sanitizeText(product.marca, "Generico"),
    descripcion: sanitizeText(product.descripcion),
    precio_compra: Number(product.precio_compra || 0),
    precio_venta: Number(product.precio_venta || 0),
    stock,
    estado: sanitizeText(product.estado, stock <= 2 ? "Bajo stock" : "Disponible"),
    fecha_ingreso: sanitizeText(product.fecha_ingreso, new Date().toISOString().slice(0, 10)),
    sku: sanitizeText(product.sku, `SKU-${Date.now()}`),
    proveedor: sanitizeText(product.proveedor),
    garantia: sanitizeText(product.garantia),
    imagenes: images.map((item) => sanitizeText(item)).filter(Boolean)
  };
}

module.exports = {
  getSupabase,
  sendJson,
  sendError,
  sanitizeProduct
};
