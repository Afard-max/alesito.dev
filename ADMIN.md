# Panel de administración (`/admin`)

Edita **§ Acerca de mí**, **§ Experiencia** y **§ Proyectos** en ES/EN sin tocar código.

## Cómo funciona

```
/admin (Preact, protegido por Cloudflare Access)
   │  GET/PUT /api/admin/content/{about|experience|projects}
   ▼
Función en Cloudflare (valida JWT de Access + esquema Zod)
   │  commit vía GitHub API (src/content/*.json)
   ▼
Cloudflare reconstruye el sitio estático (~1 min)
```

- Contenido: `src/content/about.json`, `experience.json`, `projects.json`.
- Esquema único (build + API + UI): `src/lib/content-schema.ts`. Un JSON inválido no se puede guardar y rompe el build en vez de publicar algo roto.
- El orden del array es el orden en el sitio. `visible: false` lo oculta del sitio (**sigue visible en GitHub: el repo es público**).
- Texto admite `**negrita**`, `*cursiva*` y `[texto](https://…)`; todo lo demás se escapa.
- Cada guardado = 1 commit en `main`. Para deshacer: `git revert <sha>`. Haz `git pull` antes de trabajar en local.

## Puesta en marcha (una sola vez)

### 1. Token de GitHub
GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate:
- Repository access: *Only select repositories* → `alesito.dev`
- Permissions: **Contents: Read and write** (nada más)
- Expiración: 90 días–1 año (anota cuándo renovarlo)

### 2. Cloudflare Access (Zero Trust, plan gratis)
Zero Trust → Access → Applications → **Add → Self-hosted**:
- Dominios: `alesito.dev/admin` y `alesito.dev/api/admin` (agrega ambos paths).
- Política: *Allow* → Include → **Emails** → tu email. Login con One-time PIN o GitHub.
- Copia el **Application Audience (AUD) Tag** y tu team domain (`<equipo>.cloudflareaccess.com`).
- Repite (o agrega como dominio extra) para `*.pages.dev` si usas URLs de preview, o desactiva el acceso público a previews.

### 3. Secretos en Cloudflare Pages (proyecto `alesito-dev`)
Desde la terminal (tras `npx wrangler login`); cada comando pide el valor de forma interactiva:

```bash
npx wrangler pages secret put GITHUB_TOKEN --project-name alesito-dev
npx wrangler pages secret put CF_ACCESS_TEAM_DOMAIN --project-name alesito-dev   # <equipo>.cloudflareaccess.com
npx wrangler pages secret put CF_ACCESS_AUD --project-name alesito-dev           # AUD tag
npx wrangler pages secret put ADMIN_EMAILS --project-name alesito-dev            # tu email
```

Los secretos se aplican en el siguiente deploy.

### 4. Runtime
`wrangler.jsonc` fija `compatibility_date` y `nodejs_compat` para Pages; no hace falta tocar el dashboard.
Cloudflare Pages ejecuta `npm run build` y publica `dist` (incluye `dist/_worker.js` para la API).

El aviso de build *"Invalid binding SESSION"* es informativo: no usamos sesiones de Astro.

## Desarrollo local
```bash
cp .dev.vars.example .dev.vars   # rellena GITHUB_TOKEN, usa una rama de prueba
npm run build
npx wrangler pages dev dist --compatibility-flags nodejs_compat
# abre http://localhost:8788/admin/
```

## Notas legales
- Sólo se almacenan datos propios publicados voluntariamente; sin datos de visitantes ni formularios → sin obligaciones extra bajo la Ley 25.326 (AR).
- La cookie de Access es estrictamente necesaria y sólo afecta a `/admin`; los visitantes no reciben cookies nuevas.
- Repo público: no guardes en el contenido nada confidencial (NDAs, clientes, montos), aunque esté oculto.
- Nunca commitees el token: `.dev.vars` y `.env` están en `.gitignore`.
