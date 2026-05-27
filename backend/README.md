# Backend TechStock PY

Backend simple en Node.js sin dependencias externas.

## Ejecutar

Desde la carpeta principal del proyecto:

```bash
node backend/server.js
```

Luego abrir:

```text
http://localhost:8000/
http://192.168.0.3:8000/
```

## Endpoints

- `GET /api/products`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `POST /api/upload`

Los productos se guardan en `data/products.json`.
Las imagenes subidas se guardan en `img/products/`.
