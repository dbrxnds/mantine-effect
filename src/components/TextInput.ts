/**
 * TextInput — Mantine `TextInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/TextInput`: `InputBase` with an
 * `<input>` and the `TextInput` static selector. Same DOM, classes, ids,
 * ARIA wiring and CSS variables (see `Input.ts`).
 *
 * The value is controlled: `value` in, `onChange(value)` out on every edit.
 *
 *   TextInput(h, { label: "Name", value: model.name, onChange: (name) => Msg.UpdatedName({ name }) })
 *
 * Returns the root (`InputWrapper`'s `div`). Declared divergences: those of
 * `Input.ts`.
 */
import type { Html } from "@effect/ui/html"
import { useProps } from "../core/styles.ts"
import { bindField, type InputBaseOptions, renderInputBase, textFieldAttrs } from "./Input.ts"

export type { InputBaseSelector as TextInputSelector } from "./Input.ts"

export interface TextInputOptions<Msg> extends Omit<InputBaseOptions<Msg>, "component"> {}

export const TextInput = <Msg>(h: Html.H<Msg>, options: TextInputOptions<Msg> = {}) => {
  const base = useProps("InputBase", { withAria: true, size: "sm" } as Partial<TextInputOptions<Msg>>, options)
  const props = useProps("TextInput", null, base)
  return renderInputBase(h, bindField(h.input, props), props, {
    staticSelector: "TextInput",
    fieldAttrs: textFieldAttrs(props)
  }).root
}
