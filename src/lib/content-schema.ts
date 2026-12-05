// Fuente única de verdad del contenido editable.
// La usan: el build del sitio (src/lib/content.ts) y la API de administración.
import { z } from "zod";

export const localized = z.object({
  es: z.string().trim().min(1, "Falta el texto en español"),
  en: z.string().trim().min(1, "Falta el texto en inglés"),
});
export type Localized = z.infer<typeof localized>;

const id = z
  .string()
  .regex(/^[a-z0-9-]+$/, "id: sólo minúsculas, números y guiones")
  .max(64);
const tag = z.string().trim().min(1, "Tag vacío").max(40, "Tag demasiado largo (máx. 40)");
const url = z.string().refine((u) => {
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
}, "Debe ser una URL completa que empiece con https://");

export const aboutSchema = z.object({
  paragraphs: z.array(localized).min(1).max(20),
});

export const experienceItemSchema = z.object({
  id,
  date: localized,
  title: localized,
  tech: z.array(tag).max(15),
  description: localized,
  visible: z.boolean(),
});

export const projectItemSchema = z.object({
  id,
  name: z.string().trim().min(1, "Falta el nombre").max(60, "Nombre demasiado largo (máx. 60)"),
  repoUrl: url.optional(),
  liveUrl: url.optional(),
  description: localized,
  tags: z.array(tag).max(10),
  visible: z.boolean(),
});

const uniqueIds = <T extends { id: string }>(items: T[]) =>
  new Set(items.map((i) => i.id)).size === items.length;

// El orden del array ES el orden de visualización.
export const experienceSchema = z
  .array(experienceItemSchema)
  .max(50)
  .refine(uniqueIds, "Hay ids repetidos");
export const projectsSchema = z
  .array(projectItemSchema)
  .max(50)
  .refine(uniqueIds, "Hay ids repetidos");

export const sectionSchemas = {
  about: aboutSchema,
  experience: experienceSchema,
  projects: projectsSchema,
} as const;

export type Section = keyof typeof sectionSchemas;
export const SECTIONS = Object.keys(sectionSchemas) as Section[];
export const isSection = (s: unknown): s is Section =>
  typeof s === "string" && s in sectionSchemas;

export type About = z.infer<typeof aboutSchema>;
export type ExperienceItem = z.infer<typeof experienceItemSchema>;
export type ProjectItem = z.infer<typeof projectItemSchema>;
