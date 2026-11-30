/**
 * Textarea — Mantine `Textarea` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Textarea`: `InputBase` with a
 * `<textarea>`, `multiline`, and `--input-resize`. Same DOM, classes, ids,
 * ARIA wiring and CSS variables (see `Input.ts`).
 *
 *   Textarea(h, { label: "Bio", value: model.bio, onChange: (bio) => Msg.UpdatedBio({ bio }), rows: 4 })
 *
 * Declared divergences: no `autosize` (Mantine measures the text with a
 * hidden copy of the textarea on every change); `autosize`, `minRows` and
 * `maxRows` only write what Mantine writes without measuring
 * (`data-no-overflow` and, as a static fallback, the `rows` attribute from
 * `minRows`). Those of `Input.ts` too.
 */
import type { Html } from "@effect/ui/html"
import { useProps } from "../core/styles.ts"
import { bindField, type InputBaseOptions, renderInputBase, textFieldAttrs } from "./Input.ts"

export type { InputBaseSelector as TextareaSelector } from "./Input.ts"

export interface TextareaOptions<Msg> extends Omit<InputBaseOptions<Msg>, "component" | "type"> {
  /** CSS `resize` of the textarea, Mantine's `--input-resize`. */
  readonly resize?: "none" | "vertical" | "both" | "horizontal" | (string & {}) | undefined
  readonly rows?: number | undefined
  /** Accepted for API parity; the textarea doesn't grow (see divergences). */
  readonly autosize?: boolean | undefined
  readonly minRows?: number | undefined
  readonly maxRows?: number | undefined
}

export const Textarea = <Msg>(h: Html.H<Msg>, options: TextareaOptions<Msg> = {}) => {
  const base = useProps("InputBase", { withAria: true, size: "sm" } as Partial<TextareaOptions<Msg>>, options)
  const props = useProps("Textarea", { size: "sm" } as Partial<TextareaOptions<Msg>>, base)
  const rows = props.rows ?? (props.autosize ? props.minRows : undefined)
  return renderInputBase(h, bindField(h.textarea, props), { ...props, multiline: true }, {
    staticSelector: "Textarea",
    fieldAttrs: {
      ...textFieldAttrs(props),
      rows: rows === undefined ? undefined : String(rows),
      "data-no-overflow": props.autosize && props.maxRows === undefined ? "true" : undefined
    },
    frame: { multiline: true },
    fieldStyle: { "--input-resize": props.resize }
  }).root
}
