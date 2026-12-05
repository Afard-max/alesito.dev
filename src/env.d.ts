/// <reference types="astro/client" />

interface AdminEnv {
  /** Token fine-grained de GitHub: sólo este repo, Contents read/write. */
  GITHUB_TOKEN: string;
  GITHUB_OWNER?: string; // default: Afard-max
  GITHUB_REPO?: string; // default: alesito.dev
  GITHUB_BRANCH?: string; // default: main
  /** p.ej. "tu-equipo.cloudflareaccess.com" */
  CF_ACCESS_TEAM_DOMAIN: string;
  /** Application Audience (AUD) tag de la app de Access. */
  CF_ACCESS_AUD: string;
  /** Opcional: email(s) permitido(s), separados por coma. Defensa extra además de la política de Access. */
  ADMIN_EMAILS?: string;
  /** Sólo desarrollo local: "true" salta la verificación de Access si el host es localhost. */
  ADMIN_DEV_BYPASS?: string;
}

type Runtime = import('@astrojs/cloudflare').Runtime<AdminEnv>;

declare namespace App {
  interface Locals extends Runtime {}
}
