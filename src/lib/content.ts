// Carga y valida el contenido en tiempo de build. Un JSON inválido rompe el build
// con un error claro en vez de publicar un sitio roto.
import aboutJson from "../content/about.json";
import experienceJson from "../content/experience.json";
import projectsJson from "../content/projects.json";
import { aboutSchema, experienceSchema, projectsSchema } from "./content-schema";

export const about = aboutSchema.parse(aboutJson);
export const experience = experienceSchema.parse(experienceJson).filter((e) => e.visible);
export const projects = projectsSchema.parse(projectsJson).filter((p) => p.visible);
