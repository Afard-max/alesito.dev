import type { Section } from "../../lib/content-schema";

export interface Loaded<T> {
  data: T;
  version: string;
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public issues?: { path: (string | number)[]; message: string }[]) {
    super(message);
  }
}

async function call<T>(section: Section, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin/content/${section}`, {
    credentials: "same-origin",
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Error ${res.status}`, res.status, body.issues);
  return body as T;
}

export const loadSection = <T,>(section: Section) => call<Loaded<T>>(section);

export const saveSection = (section: Section, data: unknown, version: string) =>
  call<{ version: string; commitUrl?: string }>(section, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data, version }),
  });
