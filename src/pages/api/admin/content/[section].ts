import type { APIRoute } from "astro";
import { isSection, sectionSchemas } from "../../../../lib/content-schema";
import { AuthError, requireAdmin } from "../../../../lib/auth";
import { ConflictError, GitHubContentRepository } from "../../../../lib/content-repository";

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function handleError(err: unknown) {
  if (err instanceof AuthError) return json({ error: err.message }, err.status);
  if (err instanceof ConflictError) return json({ error: err.message }, 409);
  console.error(err);
  return json({ error: "Error interno" }, 500);
}

export const GET: APIRoute = async ({ params, request, locals }) => {
  const env = locals.runtime.env;
  try {
    await requireAdmin(request, env);
    if (!isSection(params.section)) return json({ error: "Sección desconocida" }, 400);
    const stored = await new GitHubContentRepository(env).get(params.section);
    return json(stored);
  } catch (err) {
    return handleError(err);
  }
};

export const PUT: APIRoute = async ({ params, request, locals }) => {
  const env = locals.runtime.env;
  try {
    const author = await requireAdmin(request, env);
    const section = params.section;
    if (!isSection(section)) return json({ error: "Sección desconocida" }, 400);
    if (!request.headers.get("Content-Type")?.includes("application/json")) {
      return json({ error: "Content-Type debe ser application/json" }, 415);
    }

    const body = (await request.json().catch(() => null)) as { data?: unknown; version?: unknown } | null;
    if (!body || typeof body.version !== "string") {
      return json({ error: "Falta 'version'" }, 400);
    }

    // Misma validación que el build: si pasa aquí, el build no se rompe.
    const parsed = sectionSchemas[section].safeParse(body.data);
    if (!parsed.success) {
      return json({ error: "Datos inválidos", issues: parsed.error.issues }, 422);
    }

    const result = await new GitHubContentRepository(env).save(section, parsed.data, body.version, author);
    return json(result);
  } catch (err) {
    return handleError(err);
  }
};
