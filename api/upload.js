const fs = require("fs/promises");
const path = require("path");
const formidableModule = require("formidable");
const { getSupabase, sendJson, sendError } = require("./_utils/supabase");

const formidable = formidableModule.formidable || formidableModule;

module.exports.config = {
  api: {
    bodyParser: false
  }
};

function parseForm(req) {
  const form = formidable({
    multiples: true,
    maxFileSize: 8 * 1024 * 1024,
    filter: ({ mimetype }) => Boolean(mimetype && mimetype.startsWith("image/"))
  });

  return new Promise((resolve, reject) => {
    form.parse(req, (error, fields, files) => {
      if (error) reject(error);
      else resolve({ fields, files });
    });
  });
}

function safeFileName(name) {
  const ext = path.extname(name || "").toLowerCase();
  const base = path.basename(name || "producto", ext)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  return `${base || "producto"}-${Date.now()}${ext || ".jpg"}`;
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return sendError(res, 405, "Metodo no permitido");
    }

    const bucket = process.env.SUPABASE_BUCKET || "product-images";
    const supabase = getSupabase();
    const { files } = await parseForm(req);
    const input = files.images || files.file || [];
    const imageFiles = Array.isArray(input) ? input : [input];
    const publicUrls = [];

    for (const file of imageFiles.filter(Boolean)) {
      const buffer = await fs.readFile(file.filepath);
      const fileName = safeFileName(file.originalFilename);
      const storagePath = `products/${fileName}`;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, buffer, {
          contentType: file.mimetype || "image/jpeg",
          upsert: false
        });

      if (error) throw error;

      const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
      publicUrls.push(data.publicUrl);
    }

    return sendJson(res, 201, { files: publicUrls });
  } catch (error) {
    return sendError(res, 500, error.message || "No se pudieron subir las imagenes");
  }
};
