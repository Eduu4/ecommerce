# Conexion Supabase + Vercel

## 1. Crear tabla y bucket

En Supabase:

1. Abrir el proyecto.
2. Ir a **SQL Editor**.
3. Crear un nuevo query.
4. Pegar y ejecutar el contenido de `supabase/schema.sql`.

Esto crea:

- Tabla `public.products`.
- Bucket publico `product-images`.
- Politica de lectura publica para productos e imagenes.
- Algunos productos iniciales.

## 2. Copiar credenciales de Supabase

En Supabase:

1. Ir a **Project Settings**.
2. Entrar en **API**.
3. Copiar:
   - `Project URL`
   - `service_role` key

La `service_role` key es privada. No la pongas en archivos del frontend.

## 3. Configurar variables en Vercel

En Vercel, dentro del proyecto:

1. Ir a **Settings**.
2. Entrar en **Environment Variables**.
3. Crear:

```text
SUPABASE_URL=https://TU-PROYECTO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=TU_SERVICE_ROLE_KEY
SUPABASE_BUCKET=product-images
```

Guardar para Production, Preview y Development si queres probar en todos.

## 4. Subir a GitHub y desplegar

```bash
git init
git add .
git commit -m "Initial TechStock Supabase app"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

Luego en Vercel:

1. **Add New Project**.
2. Importar el repo de GitHub.
3. Deploy.

## 5. Como funciona

El frontend sigue usando:

```text
/api/products
/api/upload
```

En local con `node backend/server.js`, usa el backend local.
En Vercel, usa las funciones serverless dentro de `api/`.
