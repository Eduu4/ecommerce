(async function () {
  const api = window.TechStock;
  const grid = document.getElementById("catalogGrid");
  const search = document.getElementById("catalogSearch");
  const category = document.getElementById("catalogCategory");
  const brand = document.getElementById("catalogBrand");
  const sort = document.getElementById("catalogSort");
  const modal = document.getElementById("productModal");
  const detail = document.getElementById("productDetail");
  const closeModal = document.getElementById("closeProductModal");
  const mainWhatsApp = document.getElementById("mainWhatsApp");
  let products = [];

  function imageTag(product, className = "") {
    return `<img ${className ? `class="${className}"` : ""} src="${api.getMainImage(product)}" alt="${api.escapeHtml(product.nombre)}" loading="lazy" onerror="this.src='${api.fallbackImage}'">`;
  }

  function renderCard(product) {
    return `
      <article class="product-card">
        <button class="product-media" data-detail="${product.id}" type="button" aria-label="Ver ${api.escapeHtml(product.nombre)}">
          ${imageTag(product)}
        </button>
        <div class="product-body">
          <div class="product-meta">
            <span class="chip">${api.escapeHtml(product.categoria)}</span>
            <span class="chip">${api.escapeHtml(product.marca)}</span>
          </div>
          <h3>${api.escapeHtml(product.nombre)}</h3>
          <p class="muted">${api.escapeHtml(product.descripcion)}</p>
          <div class="price-line">
            <span class="price">${api.formatCurrency(product.precio_venta)}</span>
            <span class="stock">Stock: ${product.stock}</span>
          </div>
          <div class="card-actions">
            <a class="btn btn-primary" href="${api.whatsappUrl(product)}" target="_blank" rel="noopener">Consultar</a>
            <button class="btn btn-secondary" data-detail="${product.id}" type="button">Detalles</button>
          </div>
        </div>
      </article>
    `;
  }

  function render() {
    const filtered = api.filterProducts(products, {
      query: search.value,
      category: category.value,
      brand: brand.value,
      sort: sort.value
    });

    grid.innerHTML = filtered.length
      ? filtered.map(renderCard).join("")
      : `<div class="empty-state"><h3>No se encontraron productos</h3><p class="muted">Ajusta la busqueda o cambia los filtros.</p></div>`;
  }

  function openDetail(id) {
    const product = products.find((item) => item.id === Number(id));
    if (!product) return;
    const images = (product.imagenes.length ? product.imagenes : [api.fallbackImage])
      .map((src) => `<img src="${src}" alt="${api.escapeHtml(product.nombre)}" loading="lazy" onerror="this.src='${api.fallbackImage}'">`)
      .join("");
    detail.innerHTML = `
      <div class="detail-layout">
        <div>
          <div class="detail-image">${imageTag(product)}</div>
          <div class="image-preview">${images}</div>
        </div>
        <div class="detail-info">
          <span class="chip">${api.escapeHtml(product.estado)}</span>
          <h2>${api.escapeHtml(product.nombre)}</h2>
          <p class="muted">${api.escapeHtml(product.descripcion)}</p>
          <strong class="price">${api.formatCurrency(product.precio_venta)}</strong>
          <div class="spec-grid">
            <span>Categoria<strong>${api.escapeHtml(product.categoria)}</strong></span>
            <span>Marca<strong>${api.escapeHtml(product.marca)}</strong></span>
            <span>SKU<strong>${api.escapeHtml(product.sku)}</strong></span>
            <span>Stock<strong>${product.stock}</strong></span>
            <span>Garantia<strong>${api.escapeHtml(product.garantia || "Consultar")}</strong></span>
            <span>Ingreso<strong>${api.escapeHtml(product.fecha_ingreso)}</strong></span>
          </div>
          <a class="btn btn-primary" href="${api.whatsappUrl(product)}" target="_blank" rel="noopener">Consultar producto</a>
        </div>
      </div>
    `;
    modal.showModal();
  }

  try {
    products = await api.loadProducts();
    api.fillSelect(category, products.map((item) => item.categoria), "Todas las categorias");
    api.fillSelect(brand, products.map((item) => item.marca), "Todas las marcas");
    mainWhatsApp.href = `https://wa.me/${api.whatsappNumber}`;
    render();
  } catch (error) {
    grid.innerHTML = `<div class="empty-state"><h3>No se pudo cargar el catalogo</h3><p class="muted">${api.escapeHtml(error.message)}</p></div>`;
  }

  [search, category, brand, sort].forEach((control) => control.addEventListener("input", render));
  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-detail]");
    if (button) openDetail(button.dataset.detail);
  });
  closeModal.addEventListener("click", () => modal.close());
})();
