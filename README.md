# alesito.dev

Personal portfolio of **Alexander Ruiz Diaz** — live at **[alesito.dev](https://alesito.dev)**.

A fast, bilingual (ES/EN) static site built with [Astro](https://astro.build/) and deployed on Cloudflare Pages, with a small private admin panel to edit its content without touching code.

## ✨ Features

- **Static-first**: every public page is pre-rendered at build time; no JavaScript is shipped for the content itself.
- **Bilingual (ES/EN)**: routes under `/es` and `/en`, UI strings in `src/i18n`, content stored side by side in both languages.
- **Content as data**: *About me*, *Experience* and *Projects* live in `src/content/*.json`, validated with a Zod schema at build time — invalid content fails the build instead of being published.
- **Admin panel (`/admin`)**: edit, add, hide, remove and reorder entries in both languages. Each save becomes a Git commit that triggers a new deploy.
- **Details**: View Transitions, particle canvas background, tech-stack ticker, responsive layout.

## 🛠️ Tech stack

| Area | Tools |
| --- | --- |
| Framework | Astro 5, TypeScript |
| Styling | Plain CSS (modular stylesheets) |
| Admin UI | Preact island (loaded only on `/admin`) |
| Validation | Zod (shared by build, API and UI) |
| Hosting | Cloudflare Pages + Pages Functions |
| Auth | Cloudflare Access (Zero Trust) |
| Content storage | This GitHub repository (via GitHub REST API) |

## 🧭 How the admin panel works

```
/admin (Preact)  ──►  Cloudflare Access login
      │
      ▼
/api/admin/content/:section   (Cloudflare Pages Function)
      │  verifies the Access JWT, validates with Zod
      ▼
GitHub API commit → src/content/*.json → Cloudflare rebuilds the static site (~1 min)
```

Setup, secrets and maintenance are documented in **[ADMIN.md](ADMIN.md)**.

## 📂 Project structure

```
/
├── public/                  # Static assets (favicons, images, redirects)
├── src/
│   ├── components/          # Astro components (+ admin/ Preact components)
│   ├── content/             # Editable content: about, experience, projects (JSON)
│   ├── data/                # Profile, social links, tech stack
│   ├── i18n/                # UI translations and helpers
│   ├── layouts/             # Base layout
│   ├── lib/                 # Content schema, loaders, auth, GitHub repository
│   ├── pages/               # /[lang], /admin and /api/admin routes
│   └── styles/              # Global and component styles
├── ADMIN.md                 # Admin panel setup guide
├── astro.config.mjs
└── wrangler.jsonc           # Cloudflare Pages runtime config
```

## 🚀 Getting started

```bash
git clone https://github.com/Afard-max/alesito.dev.git
cd alesito.dev
npm install
npm run dev        # http://localhost:4321
```

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Preview the production build |

To try the admin API locally, see *Desarrollo local* in [ADMIN.md](ADMIN.md).

## ✒️ Author

**Alexander Ruiz Diaz** — [alesito.dev](https://alesito.dev) · [af.alexander.rd@gmail.com](mailto:af.alexander.rd@gmail.com)
