const { getSupabase, sendJson, sendError, sanitizeProduct } = require("../_utils/supabase");

module.exports = async function handler(req, res) {
  try {
    const id = Number(req.query.id);
    if (!id) return sendError(res, 400, "ID invalido");

    const supabase = getSupabase();

    if (req.method === "PUT") {
      const product = sanitizeProduct({ ...(req.body || {}), id });

      const { data, error } = await supabase
        .from("products")
        .update(product)
        .eq("id", id)
        .select("*")
        .single();

      if (error) throw error;
      return sendJson(res, 200, data);
    }

    if (req.method === "DELETE") {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return sendJson(res, 200, { ok: true });
    }

    res.setHeader("Allow", "PUT, DELETE");
    return sendError(res, 405, "Metodo no permitido");
  } catch (error) {
    return sendError(res, 500, error.message || "Error interno");
  }
};
