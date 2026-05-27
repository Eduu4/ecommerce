(async function () {
  const api = window.TechStock;
  const loginScreen = document.getElementById("loginScreen");
  const adminApp = document.getElementById("adminApp");
  const loginForm = document.getElementById("loginForm");
  const loginAlert = document.getElementById("loginAlert");
  const logoutBtn = document.getElementById("logoutBtn");
  const table = document.getElementById("productsTable");
  const search = document.getElementById("adminSearch");
  const category = document.getElementById("adminCategory");
  const brand = document.getElementById("adminBrand");
  const sort = document.getElementById("adminSort");
  const formModal = document.getElementById("productFormModal");
  const productForm = document.getElementById("productForm");
  const formTitle = document.getElementById("formTitle");
  const imageInput = document.getElementById("imagenes");
  const imageFiles = document.getElementById("imageFiles");
  const imagePreview = document.getElementById("formImagePreview");
  const categoryOptions = document.getElementById("categoryOptions");
  let products = [];

  function setSession(isActive) {
    if (isActive) {
      sessionStorage.setItem(api.sessionKey, "active");
      loginScreen.classList.add("is-hidden");
      adminApp.classList.remove("is-hidden");
      return;
    }
    sessionStorage.removeItem(api.sessionKey);
    loginScreen.classList.remove("is-hidden");
    adminApp.classList.add("is-hidden");
  }

  function productImage(product) {
    return `<img src="${api.getMainImage(product)}" alt="${api.escapeHtml(product.nombre)}" loading="lazy" onerror="this.src='${api.fallbackImage}'">`;
  }

  function getState() {
    return {
      query: search.value,
      category: category.value,
      brand: brand.value,
      sort: sort.value
    };
  }

  function refreshFilters() {
    api.fillSelect(category, products.map((item) => item.categoria), "Todas");
    api.fillSelect(brand, products.map((item) => item.marca), "Todas");
    categoryOptions.innerHTML = api.categories.map((item) => `<option value="${item}"></option>`).join("");
  }

  function renderStats() {
    const total = products.length;
    const low = products.filter((product) => product.stock <= 2).length;
    const inventory = products.reduce((sum, product) => sum + product.precio_compra * product.stock, 0);
    const profit = products.reduce((sum, product) => sum + api.getProfit(product) * product.stock, 0);
    const latest = [...products].sort((a, b) => new Date(b.fecha_ingreso) - new Date(a.fecha_ingreso))[0];

    document.getElementById("statTotal").textContent = total;
    document.getElementById("statLow").textContent = low;
    document.getElementById("statTop").textContent = latest ? latest.categoria : "-";
    document.getElementById("statInventory").textContent = api.formatCurrency(inventory);
    document.getElementById("statProfit").textContent = api.formatCurrency(profit);
  }

  function renderChart() {
    const chart = document.getElementById("categoryChart");
    const counts = products.reduce((acc, product) => {
      acc[product.categoria] = (acc[product.categoria] || 0) + 1;
      return acc;
    }, {});
    const max = Math.max(1, ...Object.values(counts));
    chart.innerHTML = Object.entries(counts).map(([name, count]) => `
      <div class="bar-row">
        <strong>${api.escapeHtml(name)}</strong>
        <span class="bar-track"><span class="bar-fill" style="width:${(count / max) * 100}%"></span></span>
        <span>${count}</span>
      </div>
    `).join("") || `<p class="muted">Sin productos cargados.</p>`;
  }

  function renderTable() {
    const filtered = api.filterProducts(products, getState());
    table.innerHTML = filtered.map((product) => `
      <tr>
        <td>
          <div class="table-product">
            ${productImage(product)}
            <span><strong>${api.escapeHtml(product.nombre)}</strong><br><small class="muted">${api.escapeHtml(product.sku)}</small></span>
          </div>
        </td>
        <td>${api.escapeHtml(product.categoria)}</td>
        <td>${api.formatCurrency(product.precio_compra)}</td>
        <td>${api.formatCurrency(product.precio_venta)}</td>
        <td>${api.formatCurrency(api.getProfit(product))}</td>
        <td>${product.stock}</td>
        <td><span class="chip">${api.escapeHtml(product.stock <= 0 ? "Agotado" : product.estado)}</span></td>
        <td>
          <div class="table-actions">
            <button class="mini-btn" type="button" data-edit="${product.id}">Editar</button>
            <button class="mini-btn btn-danger" type="button" data-delete="${product.id}">Eliminar</button>
          </div>
        </td>
      </tr>
    `).join("") || `<tr><td colspan="8">No hay productos para mostrar.</td></tr>`;
  }

  function renderAll() {
    refreshFilters();
    renderStats();
    renderChart();
    renderTable();
  }

  function openForm(product) {
    productForm.reset();
    document.getElementById("productId").value = product?.id || "";
    formTitle.textContent = product ? "Editar producto" : "Agregar producto";
    const data = product || {
      fecha_ingreso: new Date().toISOString().slice(0, 10),
      estado: "Disponible",
      imagenes: []
    };
    ["nombre", "categoria", "marca", "sku", "precio_compra", "precio_venta", "stock", "estado", "proveedor", "garantia", "fecha_ingreso", "descripcion"].forEach((field) => {
      const input = document.getElementById(field);
      if (input) input.value = data[field] || "";
    });
    imageInput.value = (data.imagenes || []).join(", ");
    renderImagePreview();
    formModal.showModal();
  }

  function renderImagePreview() {
    const product = api.sanitizeProduct({ imagenes: imageInput.value });
    const images = product.imagenes.length ? product.imagenes : [api.fallbackImage];
    imagePreview.innerHTML = images.map((src) => `<img src="${src}" alt="Preview" onerror="this.src='${api.fallbackImage}'">`).join("");
  }

  function useSelectedImageFiles() {
    const files = [...imageFiles.files];
    if (!files.length) return;
    imagePreview.innerHTML = files.map((file) => {
      const url = URL.createObjectURL(file);
      return `<img src="${url}" alt="Preview ${api.escapeHtml(file.name)}">`;
    }).join("");
  }

  function readForm() {
    const id = Number(document.getElementById("productId").value) || Date.now();
    return api.sanitizeProduct({
      id,
      nombre: document.getElementById("nombre").value,
      categoria: document.getElementById("categoria").value,
      marca: document.getElementById("marca").value,
      descripcion: document.getElementById("descripcion").value,
      precio_compra: document.getElementById("precio_compra").value,
      precio_venta: document.getElementById("precio_venta").value,
      stock: document.getElementById("stock").value,
      estado: document.getElementById("estado").value,
      fecha_ingreso: document.getElementById("fecha_ingreso").value,
      sku: document.getElementById("sku").value,
      proveedor: document.getElementById("proveedor").value,
      garantia: document.getElementById("garantia").value,
      imagenes: imageInput.value
    });
  }

  function downloadJson() {
    const blob = new Blob([JSON.stringify(products, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "products.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  try {
    products = await api.loadProducts();
    renderAll();
  } catch (error) {
    table.innerHTML = `<tr><td colspan="8">${api.escapeHtml(error.message)}</td></tr>`;
  }

  if (sessionStorage.getItem(api.sessionKey)) setSession(true);

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const user = document.getElementById("loginUser").value.trim();
    const pass = document.getElementById("loginPass").value.trim();
    if (user === "admin" && pass === "admin123") {
      loginAlert.textContent = "";
      setSession(true);
      renderAll();
    } else {
      loginAlert.textContent = "Credenciales incorrectas.";
    }
  });

  logoutBtn.addEventListener("click", () => setSession(false));
  document.getElementById("newProductBtn").addEventListener("click", () => openForm());
  document.getElementById("closeFormModal").addEventListener("click", () => formModal.close());
  document.getElementById("cancelFormBtn").addEventListener("click", () => formModal.close());
  document.getElementById("exportBtn").addEventListener("click", downloadJson);
  imageInput.addEventListener("input", renderImagePreview);
  imageFiles.addEventListener("change", useSelectedImageFiles);
  [search, category, brand, sort].forEach((control) => control.addEventListener("input", renderTable));

  productForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = productForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = "Guardando...";
    try {
      const uploadedPaths = await api.uploadImages(imageFiles.files);
      if (uploadedPaths.length) {
        const current = imageInput.value ? `${imageInput.value}, ` : "";
        imageInput.value = `${current}${uploadedPaths.join(", ")}`;
      }

      const product = readForm();
      const index = products.findIndex((item) => item.id === product.id);
      if (index >= 0) {
        products[index] = await api.updateProduct(product.id, product);
      } else {
        products.unshift(await api.createProduct(product));
      }
      await api.saveProducts(products);
      renderAll();
      formModal.close();
    } catch (error) {
      alert(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Guardar producto";
    }
  });

  table.addEventListener("click", (event) => {
    const edit = event.target.closest("[data-edit]");
    const del = event.target.closest("[data-delete]");
    if (edit) {
      openForm(products.find((product) => product.id === Number(edit.dataset.edit)));
    }
    if (del) {
      const product = products.find((item) => item.id === Number(del.dataset.delete));
      if (product && confirm(`Eliminar ${product.nombre}?`)) {
        api.deleteProduct(product.id)
          .then(() => {
            products = products.filter((item) => item.id !== product.id);
            return api.saveProducts(products);
          })
          .then(renderAll)
          .catch((error) => alert(error.message));
      }
    }
  });
})();
