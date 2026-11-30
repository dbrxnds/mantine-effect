/**
 * NativeSelect — Mantine `NativeSelect` on Effect UI.
 *
 * Upstream: `@mantine/core/components/NativeSelect`: `InputBase` with a
 * native `<select>`, `pointer`, and `ComboboxChevron` as the default right
 * section. Same DOM, classes, ids, ARIA wiring and CSS variables (see
 * `Input.ts`).
 *
 * Options come from `data` (strings, `{ value, label, disabled }` or
 * `{ group, items }`), as Mantine's; the returned builder is the `<select>`
 * (through `forward`), so `.children(h.option…)` adds options after them,
 * where Mantine puts `children`. The value is controlled: `value` in,
 * `onChange(value)` out on `change`.
 *
 *   NativeSelect(h, { label: "Framework", data: ["React", "Vue"], value: model.framework,
 *     onChange: (framework) => Msg.PickedFramework({ framework }) })
 *
 * Declared divergences: Mantine's `children` replaces `data`, here builder
 * children are added after `data`'s options (pass no `data` to use only
 * children); the chevron is drawn inline with `ComboboxChevron`'s classes
 * rather than through another family's port, and a non-string `error` writes
 * `data-error="true"` on it where Mantine would stringify the node. Those of
 * `Input.ts` too.
 */
import type { Html } from "@effect/ui/html"
import { ComboboxClasses } from "../core/classes.ts"
import { applyBox, createStyles, useProps } from "../core/styles.ts"
import { getSize } from "../core/units.ts"
import { bindField, type InputBaseOptions, present, renderInputBase } from "./Input.ts"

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

const CHEVRON_PATH =
  "M4.93179 5.43179C4.75605 5.60753 4.75605 5.89245 4.93179 6.06819C5.10753 6.24392 5.39245 6.24392 5.56819 6.06819L7.49999 4.13638L9.43179 6.06819C9.60753 6.24392 9.89245 6.24392 10.0682 6.06819C10.2439 5.89245 10.2439 5.60753 10.0682 5.43179L7.81819 3.18179C7.73379 3.0974 7.61933 3.04999 7.49999 3.04999C7.38064 3.04999 7.26618 3.0974 7.18179 3.18179L4.93179 5.43179ZM10.0682 9.56819C10.2439 9.39245 10.2439 9.10753 10.0682 8.93179C9.89245 8.75606 9.60753 8.75606 9.43179 8.93179L7.49999 10.8636L5.56819 8.93179C5.39245 8.75606 5.10753 8.75606 4.93179 8.93179C4.75605 9.10753 4.75605 9.39245 4.93179 9.56819L7.18179 11.8182C7.35753 11.9939 7.64245 11.9939 7.81819 11.8182L10.0682 9.56819Z"

export const NativeSelect = <Msg>(h: Html.H<Msg>, options: NativeSelectOptions<Msg> = {}) => {
  const base = useProps("InputBase", { withAria: true, size: "sm" } as Partial<NativeSelectOptions<Msg>>, options)
  const props = useProps(
    "NativeSelect",
    { rightSectionPointerEvents: "none" } as Partial<NativeSelectOptions<Msg>>,
    base
  )
  // Mantine's size default comes from InputBase, but the chevron reads NativeSelect's own `size`.
  const chevronSize = options.size
  const chevronStyles = createStyles<"chevron", { theme: typeof props.theme; unstyled?: boolean | undefined }>({
    name: "ComboboxChevron",
    classes: ComboboxClasses,
    props: { theme: props.theme, unstyled: props.unstyled },
    rootSelector: "chevron",
    varsResolver: () => ({ chevron: { "--combobox-chevron-size": getSize(chevronSize, "combobox-chevron-size") } })
  })
  const error = props.error
  const chevron = applyBox(h.svg, chevronStyles("chevron"), {
    size: chevronSize,
    mod: ["combobox-chevron", { error: typeof error === "string" ? error : present(error) || undefined }],
    attrs: { viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" }
  }).children(
    h.path.attrs({ d: CHEVRON_PATH, fill: "currentColor", "fill-rule": "evenodd", "clip-rule": "evenodd" })
  )
  const option = (item: string | NativeSelectItem) => {
    const parsed = typeof item === "string" ? { value: item, label: item } : item
    return applyBox(h.option, { className: "", style: {}, attributes: {} }, {
      attrs: { value: parsed.value, disabled: parsed.disabled ? "" : undefined }
    }).children(parsed.label ?? parsed.value)
  }
  const options_ = (props.data ?? []).map((item) =>
    typeof item === "object" && "group" in item
      ? h.optgroup.attr("label", item.group).children(...item.items.map(option))
      : option(item)
  )
  const select = bindField(h.select, props, "change")
  return select.children(...options_).forward((field) =>
    renderInputBase(h, field, {
      ...props,
      pointer: true,
      rightSection: present(props.rightSection) ? props.rightSection : chevron
    }, { staticSelector: "NativeSelect", fieldAttrs: { name: props.name } }).root
  )
}
