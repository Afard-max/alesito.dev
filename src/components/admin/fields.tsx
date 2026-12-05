import type { Localized } from "../../lib/content-schema";
import { useState } from "preact/hooks";

export function LocalizedField(props: {
  label: string;
  value: Localized;
  onChange: (v: Localized) => void;
  multiline?: boolean;
}) {
  const { label, value, onChange, multiline } = props;
  const Tag = multiline ? "textarea" : "input";
  // Altura según el texto más largo, para no esconder contenido tras un scroll interno.
  const rows = multiline
    ? Math.min(14, Math.max(3, Math.ceil(Math.max(value.es.length, value.en.length) / 55) + 1))
    : undefined;
  return (
    <fieldset class="loc">
      <legend>{label}</legend>
      {(["es", "en"] as const).map((lang) => (
        <label class="loc-col" key={lang}>
          <span class="lang-badge">{lang.toUpperCase()}</span>
          <Tag
            value={value[lang]}
            rows={rows}
            class={value[lang].trim() ? "" : "empty"}
            onInput={(e) => onChange({ ...value, [lang]: (e.currentTarget as HTMLInputElement).value })}
          />
        </label>
      ))}
    </fieldset>
  );
}

export function TextField(props: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label class="field">
      <span>{props.label}</span>
      <input
        value={props.value ?? ""}
        class={props.required && !props.value?.trim() ? "empty" : ""}
        placeholder={props.placeholder}
        onInput={(e) => {
          const v = e.currentTarget.value;
          props.onChange(v.trim() ? v : undefined);
        }}
      />
    </label>
  );
}

export function TagsField(props: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (t && !props.value.includes(t)) props.onChange([...props.value, t]);
    setDraft("");
  };
  return (
    <div class="field">
      <span>{props.label}</span>
      <div class="tags">
        {props.value.map((t, i) => (
          <span class="tag" key={t}>
            {t}
            <button type="button" aria-label={`Quitar ${t}`} onClick={() => props.onChange(props.value.filter((_, j) => j !== i))}>
              ×
            </button>
          </span>
        ))}
        <input
          value={draft}
          placeholder="Agregar y Enter"
          onInput={(e) => setDraft(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
        />
      </div>
    </div>
  );
}

/** Barra de acciones de un ítem de lista: subir, bajar, visible, eliminar. */
export function ItemToolbar(props: {
  index: number;
  count: number;
  move: (from: number, to: number) => void;
  remove: () => void;
  visible?: boolean;
  onToggleVisible?: () => void;
}) {
  const { index, count, move, remove, visible, onToggleVisible } = props;
  return (
    <div class="toolbar">
      {onToggleVisible && (
        <button type="button" class={visible ? "vis on" : "vis off"} onClick={onToggleVisible} title="Mostrar/ocultar en el sitio">
          {visible ? "● Visible" : "○ Oculto"}
        </button>
      )}
      <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)} title="Subir">
        ↑
      </button>
      <button type="button" disabled={index === count - 1} onClick={() => move(index, index + 1)} title="Bajar">
        ↓
      </button>
      <button type="button" class="danger" onClick={remove} title="Eliminar">
        Eliminar
      </button>
    </div>
  );
}
