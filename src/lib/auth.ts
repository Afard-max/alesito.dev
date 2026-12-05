// Verifica que la petición viene de Cloudflare Access (Zero Trust).
// Access ya bloquea en el edge, pero validamos el JWT igual (defensa en profundidad):
// si alguien llega por otro hostname sin Access, la API sigue cerrada.
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export class AuthError extends Error {
  constructor(message: string, public status = 401) {
    super(message);
  }
}

const isLocalhost = (url: URL) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

export async function requireAdmin(request: Request, env: AdminEnv): Promise<string> {
  const url = new URL(request.url);

  // Anti-CSRF: los métodos que escriben deben venir del mismo origen.
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("Origin");
    if (origin !== url.origin) throw new AuthError("Origen no permitido", 403);
  }

  if (env.ADMIN_DEV_BYPASS === "true" && isLocalhost(url)) return "dev@localhost";

  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) throw new AuthError("Falta el token de Cloudflare Access");
  if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) {
    throw new AuthError("Access no está configurado en el servidor", 500);
  }

  const issuer = `https://${env.CF_ACCESS_TEAM_DOMAIN}`;
  let jwks = jwksCache.get(issuer);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    jwksCache.set(issuer, jwks);
  }

  let email: unknown;
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience: env.CF_ACCESS_AUD });
    email = payload.email;
  } catch {
    throw new AuthError("Token de Access inválido");
  }
  if (typeof email !== "string") throw new AuthError("Token sin email");

  const allowed = env.ADMIN_EMAILS?.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (allowed?.length && !allowed.includes(email.toLowerCase())) {
    throw new AuthError("Usuario no autorizado", 403);
  }
  return email;
}
