const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = path.resolve(__dirname, "..");
const DATA_FILE = path.join(ROOT, "data", "products.json");
const PRODUCT_IMG_DIR = path.join(ROOT, "img", "products");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon"
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 30 * 1024 * 1024) {
        reject(new Error("Payload demasiado grande"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function readProducts() {
  const content = await fs.promises.readFile(DATA_FILE, "utf8");
  return JSON.parse(content);
}

async function writeProducts(products) {
  await fs.promises.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.promises.writeFile(DATA_FILE, `${JSON.stringify(products, null, 2)}\n`, "utf8");
}

function sanitizeText(value, fallback = "") {
  return String(value || fallback).trim();
}

function sanitizeProduct(product) {
  const id = Number(product.id || Date.now());
  const stock = Number(product.stock || 0);
  const images = Array.isArray(product.imagenes)
    ? product.imagenes
    : String(product.imagenes || product.imagen || "").split(",");

  return {
    id,
    nombre: sanitizeText(product.nombre, "Producto sin nombre"),
    categoria: sanitizeText(product.categoria, "Accesorios"),
    marca: sanitizeText(product.marca, "Generico"),
    descripcion: sanitizeText(product.descripcion),
    precio_compra: Number(product.precio_compra || 0),
    precio_venta: Number(product.precio_venta || 0),
    stock,
    estado: sanitizeText(product.estado, stock <= 2 ? "Bajo stock" : "Disponible"),
    fecha_ingreso: sanitizeText(product.fecha_ingreso, new Date().toISOString().slice(0, 10)),
    sku: sanitizeText(product.sku, `SKU-${id}`),
    proveedor: sanitizeText(product.proveedor),
    garantia: sanitizeText(product.garantia),
    imagenes: images.map((item) => sanitizeText(item)).filter(Boolean)
  };
}

function safeFileName(name) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, ext)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${base || "producto"}-${Date.now()}${ext}`;
}

async function handleProducts(req, res, url) {
  const idMatch = url.pathname.match(/^\/api\/products\/(\d+)$/);

  if (req.method === "GET" && url.pathname === "/api/products") {
    return sendJson(res, 200, await readProducts());
  }

  if (req.method === "POST" && url.pathname === "/api/products") {
    const data = JSON.parse(await readBody(req) || "{}");
    const products = await readProducts();
    const nextId = products.reduce((max, item) => Math.max(max, Number(item.id || 0)), 0) + 1;
    const product = sanitizeProduct({ ...data, id: nextId });
    products.unshift(product);
    await writeProducts(products);
    return sendJson(res, 201, product);
  }

  if (req.method === "PUT" && idMatch) {
    const id = Number(idMatch[1]);
    const data = JSON.parse(await readBody(req) || "{}");
    const products = await readProducts();
    const index = products.findIndex((item) => Number(item.id) === id);
    if (index === -1) return sendError(res, 404, "Producto no encontrado");
    products[index] = sanitizeProduct({ ...products[index], ...data, id });
    await writeProducts(products);
    return sendJson(res, 200, products[index]);
  }

  if (req.method === "DELETE" && idMatch) {
    const id = Number(idMatch[1]);
    const products = await readProducts();
    const nextProducts = products.filter((item) => Number(item.id) !== id);
    if (nextProducts.length === products.length) return sendError(res, 404, "Producto no encontrado");
    await writeProducts(nextProducts);
    return sendJson(res, 200, { ok: true });
  }

  return false;
}

async function handleUpload(req, res) {
  if (req.method !== "POST") return false;
  const contentType = req.headers["content-type"] || "";
  const match = contentType.match(/boundary=(.+)$/);
  if (!match) return sendError(res, 400, "Formulario multipart invalido");

  const boundary = `--${match[1]}`;
  const raw = Buffer.from(await readBody(req), "binary");
  const parts = raw.toString("binary").split(boundary).slice(1, -1);
  const saved = [];

  await fs.promises.mkdir(PRODUCT_IMG_DIR, { recursive: true });

  for (const part of parts) {
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd === -1) continue;
    const header = part.slice(0, headerEnd);
    const fileNameMatch = header.match(/filename="([^"]+)"/);
    const typeMatch = header.match(/Content-Type:\s*([^\r\n]+)/i);
    if (!fileNameMatch || !typeMatch || !typeMatch[1].startsWith("image/")) continue;

    const fileName = safeFileName(fileNameMatch[1]);
    const filePath = path.join(PRODUCT_IMG_DIR, fileName);
    const contentBinary = part.slice(headerEnd + 4, part.lastIndexOf("\r\n"));
    await fs.promises.writeFile(filePath, Buffer.from(contentBinary, "binary"));
    saved.push(`img/products/${fileName}`);
  }

  return sendJson(res, 201, { files: saved });
}

function serveStatic(req, res, url) {
  const requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const filePath = path.resolve(ROOT, `.${requested}`);
  if (!filePath.startsWith(ROOT)) return sendError(res, 403, "Acceso denegado");

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("No encontrado");
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream"
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith("/api/products")) {
      const handled = await handleProducts(req, res, url);
      if (handled !== false) return;
    }
    if (url.pathname === "/api/upload") {
      const handled = await handleUpload(req, res);
      if (handled !== false) return;
    }
    serveStatic(req, res, url);
  } catch (error) {
    sendError(res, 500, error.message || "Error interno");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`TechStock backend: http://${HOST}:${PORT}`);
});
