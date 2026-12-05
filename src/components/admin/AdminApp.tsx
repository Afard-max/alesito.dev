import { useEffect, useMemo, useState } from "preact/hooks";
import {
  sectionSchemas,
  type About,
  type ExperienceItem,
  type ProjectItem,
  type Section,
} from "../../lib/content-schema";
import { inlineMd } from "../../lib/inline-md";
import { ApiError, loadSection, saveSection } from "./api";
import { ItemToolbar, LocalizedField, TagsField, TextField } from "./fields";

type Data = { about: About; experience: ExperienceItem[]; projects: ProjectItem[] };
const TABS: { key: Section; label: string }[] = [
  { key: "about", label: "§ Acerca de mí" },
  { key: "experience", label: "§ Experiencia" },
  { key: "projects", label: "§ Proyectos" },
];
const empty = () => ({ es: "", en: "" });

const move = <T,>(arr: T[], from: number, to: number) => {
  const next = [...arr];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
};

const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

const FIELD_LABELS: Record<string, string> = {
  paragraphs: "Párrafo", name: "Nombre", repoUrl: "Repositorio", liveUrl: "Sitio en vivo",
  description: "Descripción", title: "Título", date: "Fecha", tech: "Tecnologías", tags: "Tags",
  es: "ES", en: "EN",
};
/** ["projects"?, 0, "description", "es"] → "#1 › Descripción › ES" */
const formatPath = (path: (string | number)[]) =>
  path.map((p) => (typeof p === "number" ? `#${p + 1}` : FIELD_LABELS[p] ?? p)).join(" › ");

const uniqueId = (base: string, taken: string[]) => {
  const b = slug(base) || "item";
  let id = b;
  for (let i = 2; taken.includes(id); i++) id = `${b}-${i}`;
  return id;
};

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "saving" }
  | { kind: "saved"; commitUrl?: string }
  | { kind: "error"; message: string; issues?: string[] };

export default function AdminApp() {
  const [tab, setTab] = useState<Section>("about");
  const [data, setData] = useState<Partial<Data>>({});
  const [saved, setSaved] = useState<Partial<Record<Section, string>>>({});
  const [versions, setVersions] = useState<Partial<Record<Section, string>>>({});
  const [status, setStatus] = useState<Status>({ kind: "loading" });

  const load = async (section: Section) => {
    setStatus({ kind: "loading" });
    try {
      const res = await loadSection<any>(section);
      setData((d) => ({ ...d, [section]: res.data }));
      setSaved((s) => ({ ...s, [section]: JSON.stringify(res.data) }));
      setVersions((v) => ({ ...v, [section]: res.version }));
      setStatus({ kind: "idle" });
    } catch (e) {
      setStatus({ kind: "error", message: (e as Error).message });
    }
  };

  useEffect(() => {
    if (!data[tab]) load(tab);
    else setStatus({ kind: "idle" });
  }, [tab]);

  const dirty = (s: Section) => data[s] !== undefined && JSON.stringify(data[s]) !== saved[s];
  const anyDirty = TABS.some((t) => dirty(t.key));

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (anyDirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [anyDirty]);

  // Validación local con el MISMO esquema que usan el build y la API.
  const validation = useMemo(() => {
    const value = data[tab];
    if (value === undefined) return null;
    const r = sectionSchemas[tab].safeParse(value);
    return r.success ? null : r.error.issues.map((i) => `${formatPath(i.path) || "General"}: ${i.message}`);
  }, [data, tab]);

  const save = async () => {
    const value = data[tab];
    const version = versions[tab];
    if (value === undefined || !version) return;
    if (validation) {
      setStatus({ kind: "error", message: "Corrige los errores antes de guardar", issues: validation });
      return;
    }
    setStatus({ kind: "saving" });
    try {
      const res = await saveSection(tab, value, version);
      setVersions((v) => ({ ...v, [tab]: res.version }));
      setSaved((s) => ({ ...s, [tab]: JSON.stringify(value) }));
      setStatus({ kind: "saved", commitUrl: res.commitUrl });
    } catch (e) {
      const err = e as ApiError;
      setStatus({
        kind: "error",
        message: err.message,
        issues: err.issues?.map((i) => `${formatPath(i.path) || "General"}: ${i.message}`),
      });
    }
  };

  const set = <K extends Section>(k: K, v: Data[K]) => setData((d) => ({ ...d, [k]: v }));

  return (
    <div class="admin">
      <header class="admin-head">
        <h1>alesito.dev <small>/ admin</small></h1>
        <nav>
          {TABS.map((t) => (
            <button key={t.key} type="button" class={tab === t.key ? "tab active" : "tab"} onClick={() => setTab(t.key)}>
              {t.label}
              {dirty(t.key) && <span class="dot" title="Cambios sin guardar" />}
            </button>
          ))}
        </nav>
      </header>

      <main>
        {status.kind === "loading" && !data[tab] && <p class="muted">Cargando…</p>}
        {tab === "about" && data.about && <AboutEditor value={data.about} onChange={(v) => set("about", v)} />}
        {tab === "experience" && data.experience && (
          <ExperienceEditor value={data.experience} onChange={(v) => set("experience", v)} />
        )}
        {tab === "projects" && data.projects && <ProjectsEditor value={data.projects} onChange={(v) => set("projects", v)} />}
      </main>

      <footer class="savebar">
        <div class="status">
          {status.kind === "saving" && <span>Guardando (commit en GitHub)…</span>}
          {status.kind === "saved" && (
            <span class="ok">
              ✓ Guardado. Cloudflare está publicando (~1 min).{" "}
              {status.commitUrl && (
                <a href={status.commitUrl} target="_blank" rel="noopener noreferrer">
                  Ver commit
                </a>
              )}
            </span>
          )}
          {status.kind === "error" && (
            <div class="err">
              <strong>{status.message}</strong>
              {status.issues && (
                <ul>
                  {status.issues.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {status.kind === "idle" && validation && <span class="warn">{validation.length} campo(s) con errores</span>}
          {status.kind === "idle" && !validation && dirty(tab) && <span class="muted">Cambios sin guardar</span>}
        </div>
        <div class="actions">
          <button type="button" disabled={!dirty(tab) || status.kind === "saving"} onClick={() => load(tab)}>
            Descartar
          </button>
          <button type="button" class="primary" disabled={!dirty(tab) || status.kind === "saving"} onClick={save}>
            Guardar y publicar
          </button>
        </div>
      </footer>
    </div>
  );
}

function AboutEditor({ value, onChange }: { value: About; onChange: (v: About) => void }) {
  const ps = value.paragraphs;
  const setPs = (paragraphs: About["paragraphs"]) => onChange({ ...value, paragraphs });
  return (
    <section>
      <p class="hint">
        Admite <code>**negrita**</code>, <code>*cursiva*</code> y <code>[texto](https://…)</code>.
      </p>
      {ps.map((p, i) => (
        <div class="card" key={i}>
          <div class="card-head">
            <strong>Párrafo {i + 1}</strong>
            <ItemToolbar
              index={i}
              count={ps.length}
              move={(a, b) => setPs(move(ps, a, b))}
              remove={() => confirm("¿Eliminar este párrafo?") && setPs(ps.filter((_, j) => j !== i))}
            />
          </div>
          <LocalizedField label="Texto" multiline value={p} onChange={(v) => setPs(ps.map((x, j) => (j === i ? v : x)))} />
          <div class="preview">
            <p dangerouslySetInnerHTML={{ __html: inlineMd(p.es) }} />
            <p dangerouslySetInnerHTML={{ __html: inlineMd(p.en) }} />
          </div>
        </div>
      ))}
      <button type="button" class="add" onClick={() => setPs([...ps, empty()])}>
        + Agregar párrafo
      </button>
    </section>
  );
}

function ListEditor<T extends { id: string; visible: boolean }>(props: {
  value: T[];
  onChange: (v: T[]) => void;
  title: (item: T) => string;
  create: (taken: string[]) => T;
  render: (item: T, update: (patch: Partial<T>) => void) => preact.ComponentChildren;
  addLabel: string;
}) {
  const { value, onChange } = props;
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section>
      {value.map((item, i) => {
        const update = (patch: Partial<T>) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        const isOpen = open === item.id;
        return (
          <div class={item.visible ? "card" : "card hidden-item"} key={item.id}>
            <div class="card-head">
              <button type="button" class="expander" onClick={() => setOpen(isOpen ? null : item.id)}>
                {isOpen ? "▾" : "▸"} {props.title(item) || "(sin título)"}
              </button>
              <ItemToolbar
                index={i}
                count={value.length}
                move={(a, b) => onChange(move(value, a, b))}
                visible={item.visible}
                onToggleVisible={() => update({ visible: !item.visible } as Partial<T>)}
                remove={() =>
                  confirm(`¿Eliminar "${props.title(item)}"? Si sólo quieres esconderlo usa "Oculto".`) &&
                  onChange(value.filter((_, j) => j !== i))
                }
              />
            </div>
            {isOpen && <div class="card-body">{props.render(item, update)}</div>}
          </div>
        );
      })}
      <button
        type="button"
        class="add"
        onClick={() => {
          const item = props.create(value.map((v) => v.id));
          onChange([item, ...value]);
          setOpen(item.id);
        }}
      >
        {props.addLabel}
      </button>
    </section>
  );
}

function ExperienceEditor({ value, onChange }: { value: ExperienceItem[]; onChange: (v: ExperienceItem[]) => void }) {
  return (
    <ListEditor
      value={value}
      onChange={onChange}
      addLabel="+ Agregar experiencia (al inicio)"
      title={(e) => e.title.es || e.title.en}
      create={(taken) => ({
        id: uniqueId(`experiencia-${Date.now().toString(36)}`, taken),
        date: empty(),
        title: empty(),
        tech: [],
        description: empty(),
        visible: true,
      })}
      render={(e, update) => (
        <>
          <LocalizedField label="Puesto / título" value={e.title} onChange={(title) => update({ title })} />
          <LocalizedField label="Fecha (p.ej. 2026 · Presente / Present)" value={e.date} onChange={(date) => update({ date })} />
          <TagsField label="Tecnologías / áreas" value={e.tech} onChange={(tech) => update({ tech })} />
          <LocalizedField label="Descripción" multiline value={e.description} onChange={(description) => update({ description })} />
        </>
      )}
    />
  );
}

function ProjectsEditor({ value, onChange }: { value: ProjectItem[]; onChange: (v: ProjectItem[]) => void }) {
  return (
    <ListEditor
      value={value}
      onChange={onChange}
      addLabel="+ Agregar proyecto (al inicio)"
      title={(p) => p.name}
      create={(taken) => ({
        id: uniqueId(`proyecto-${Date.now().toString(36)}`, taken),
        name: "",
        description: empty(),
        tags: [],
        visible: true,
      })}
      render={(p, update) => (
        <>
          <TextField label="Nombre" required value={p.name} onChange={(name) => update({ name: name ?? "" })} />
          <div class="row">
            <TextField label="Repositorio (https://…)" value={p.repoUrl} onChange={(repoUrl) => update({ repoUrl })} />
            <TextField label="Sitio en vivo (opcional)" value={p.liveUrl} onChange={(liveUrl) => update({ liveUrl })} />
          </div>
          <TagsField label="Tags" value={p.tags} onChange={(tags) => update({ tags })} />
          <LocalizedField label="Descripción" multiline value={p.description} onChange={(description) => update({ description })} />
        </>
      )}
    />
  );
}
