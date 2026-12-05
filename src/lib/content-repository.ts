// Repository pattern: la API no sabe dónde vive el contenido.
// Hoy: archivos JSON en GitHub. Mañana podría ser D1/KV sin tocar la UI ni la API.
import type { Section } from "./content-schema";

export interface StoredContent {
  data: unknown;
  /** Versión actual (sha del blob en GitHub). Se usa para concurrencia optimista. */
  version: string;
}

export interface SaveResult {
  version: string;
  commitUrl?: string;
}

export interface ContentRepository {
  get(section: Section): Promise<StoredContent>;
  save(section: Section, data: unknown, baseVersion: string, author: string): Promise<SaveResult>;
}

export class ConflictError extends Error {}

const toBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
const fromBase64 = (b64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), (c) => c.charCodeAt(0)));

export class GitHubContentRepository implements ContentRepository {
  private base: string;
  private branch: string;

  constructor(private env: AdminEnv) {
    const owner = env.GITHUB_OWNER || "Afard-max";
    const repo = env.GITHUB_REPO || "alesito.dev";
    this.base = `https://api.github.com/repos/${owner}/${repo}/contents`;
    this.branch = env.GITHUB_BRANCH || "main";
  }

  // Lista blanca: el token sólo se usa sobre estos 3 archivos.
  private path(section: Section) {
    return `src/content/${section}.json`;
  }

  private headers() {
    if (!this.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN no configurado");
    return {
      Authorization: `Bearer ${this.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "alesito-dev-admin",
    };
  }

  async get(section: Section): Promise<StoredContent> {
    const res = await fetch(
      `${this.base}/${this.path(section)}?ref=${encodeURIComponent(this.branch)}`,
      { headers: this.headers() },
    );
    if (!res.ok) throw new Error(`GitHub GET ${res.status}`);
    const json = (await res.json()) as { content: string; sha: string };
    return { data: JSON.parse(fromBase64(json.content)), version: json.sha };
  }

  async save(section: Section, data: unknown, baseVersion: string, author: string): Promise<SaveResult> {
    const res = await fetch(`${this.base}/${this.path(section)}`, {
      method: "PUT",
      headers: { ...this.headers(), "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `content(admin): actualizar ${section}\n\nEditado desde /admin por ${author}`,
        content: toBase64(JSON.stringify(data, null, 2) + "\n"),
        sha: baseVersion,
        branch: this.branch,
      }),
    });
    if (res.status === 409 || res.status === 422) {
      throw new ConflictError("El archivo cambió desde que lo abriste. Recarga para ver la última versión.");
    }
    if (!res.ok) throw new Error(`GitHub PUT ${res.status}`);
    const json = (await res.json()) as { content: { sha: string }; commit: { html_url: string } };
    return { version: json.content.sha, commitUrl: json.commit.html_url };
  }
}
