const { getSupabase, sendJson, sendError, sanitizeProduct } = require("../_utils/supabase");

module.exports = async function handler(req, res) {
  try {
    const supabase = getSupabase();

    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("fecha_ingreso", { ascending: false })
        .order("id", { ascending: false });

      if (error) throw error;
      return sendJson(res, 200, data || []);
    }

    if (req.method === "POST") {
      const product = sanitizeProduct(req.body || {});
      delete product.id;

      const { data, error } = await supabase
        .from("products")
        .insert(product)
        .select("*")
        .single();

      if (error) throw error;
      return sendJson(res, 201, data);
    }

    res.setHeader("Allow", "GET, POST");
    return sendError(res, 405, "Metodo no permitido");
  } catch (error) {
    return sendError(res, 500, error.message || "Error interno");
  }
};
