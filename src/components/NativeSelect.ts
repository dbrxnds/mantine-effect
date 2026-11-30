/**
 * NativeSelect — Mantine `NativeSelect` on Effect UI.
 *
 * Upstream: `@mantine/core/components/NativeSelect`: `InputBase` with a
 * native `<select>`, `pointer`, and `ComboboxChevron` as the default right
 * section. Same DOM, classes, ids, ARIA wiring and CSS variables (see
 * `Input.ts`).
 *
 * Options come from `data` (strings, `{ value, label, disabled }` or
 * `{ group, items }`), or from `children` (`h.option…` builders), which
 * replace `data` as in Mantine. The value is controlled: `value` in,
 * `onChange(value)` out on `change`.
 *
 *   NativeSelect(h, { label: "Framework", data: ["React", "Vue"], value: model.framework,
 *     onChange: (framework) => Msg.PickedFramework({ framework }) })
 *
 * Returns the root. Declared divergences: those of `Input.ts`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ComboboxChevron } from "./Combobox.ts"
import { bindField, type InputBaseOptions, present, renderInputBase, textFieldAttrs, useInputProps } from "./Input.ts"

export type { InputBaseSelector as NativeSelectSelector } from "./Input.ts"

export interface NativeSelectItem {
  readonly value: string
  readonly label?: string | undefined
  readonly disabled?: boolean | undefined
}

export interface NativeSelectGroup {
  readonly group: string
  readonly items: ReadonlyArray<string | NativeSelectItem>
}

export type NativeSelectData = ReadonlyArray<string | NativeSelectItem | NativeSelectGroup>

export interface NativeSelectOptions<Msg>
  extends Omit<InputBaseOptions<Msg>, "component" | "type" | "placeholder" | "readOnly" | "autoComplete">
{
  readonly data?: NativeSelectData | undefined
}

export const NativeSelect = <Msg>(h: Html.H<Msg>, options: NativeSelectOptions<Msg> = {}) => {
  const outer = useInputProps(
    "NativeSelect",
    { size: "sm", rightSectionPointerEvents: "none" } as Partial<NativeSelectOptions<Msg>>,
    options
  )
  const props = useInputProps("InputBase", { withAria: true, size: "sm" } as Partial<NativeSelectOptions<Msg>>, outer)
  const option = (item: string | NativeSelectItem) => {
    const parsed = typeof item === "string" ? { value: item, label: item } : { ...item, label: item.label ?? item.value }
    return h.option.attrs({ value: parsed.value, disabled: parsed.disabled ? "" : undefined }).children(parsed.label)
  }
  const children: View.Input<Msg> = present(props.children)
    ? props.children
    : (props.data ?? []).map((item) =>
      typeof item === "object" && "group" in item
        ? h.optgroup.attr("label", item.group).children(...item.items.map(option))
        : option(item)
    )
  const select = bindField(h.select, props, "change").children(children)
  return renderInputBase(h, select, {
    ...props,
    pointer: true,
    rightSection: present(props.rightSection)
      ? props.rightSection
      : ComboboxChevron(h, { size: outer.size, error: props.error, unstyled: props.unstyled, theme: props.theme })
  }, {
    staticSelector: "NativeSelect",
    fieldAttrs: textFieldAttrs(props)
  }).root
}
