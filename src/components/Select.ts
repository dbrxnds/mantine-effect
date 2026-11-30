/**
 * Select — Mantine `Select` on Effect UI, built on the `@effect/ui-kit`
 * headless `Combobox`, drawn with Mantine's `InputBase` (from `Input.ts`)
 * and options dropdown (from `Combobox.ts`).
 *
 * Upstream: `@mantine/core/components/Select`. Same DOM (`InputWrapper` root
 * with label/description/error, `Input` wrapper with the chevron in the
 * right section, a read-only `<input>` unless `searchable`; then the
 * dropdown with its options; then Mantine's hidden input), classes, data
 * attributes and CSS variables.
 *
 * The kit owns the keyboard (arrows, Enter, Escape, typeahead), the
 * highlight, focus and placement. The caller owns the value, whether the
 * dropdown is open and, when `searchable`, the search text:
 *
 *   Select(h, {
 *     label: "Framework",
 *     data: ["React", "Svelte", "Effect UI"],
 *     value: model.framework,
 *     onChange: (value) => Msg.PickedFramework({ value }),
 *     dropdownOpened: model.frameworkOpen,
 *     onDropdownOpen: Msg.RequestedOpenFramework(),
 *     onDropdownClose: Msg.RequestedCloseFramework()
 *   })
 *
 * Picking the selected option again asks for `null` while `allowDeselect`
 * (default), as Mantine's.
 *
 * Declared divergences:
 * - Controlled only: `dropdownOpened` (and `searchValue` when searchable)
 *   live in the caller, which hears `onDropdownOpen`/`onDropdownClose`/
 *   `onSearchChange`; there's no `defaultValue`/`defaultDropdownOpened`/
 *   `defaultSearchValue`. Mantine keeps them itself when uncontrolled.
 * - The input is the kit's combobox: it has `role="combobox"`,
 *   `aria-expanded`, `aria-controls`, `aria-activedescendant`,
 *   `aria-autocomplete`, `spellcheck`/`autocorrect`/`autocapitalize` and the
 *   kit's `data-popup-open`/`data-pressed`/`data-combobox-input`. A press on
 *   the input opens the dropdown (kit `openOnInputClick`); Mantine toggles.
 * - `clearable`/`ClearButton`, `selectFirstOptionOnChange`,
 *   `autoSelectOnBlur`, `openOnFocus` and a custom `filter` function aren't
 *   ported (Mantine's default filter is). Groups are.
 * - The dropdown: see `Combobox.ts` (top layer, kit positioner, native
 *   scrolling instead of `ScrollArea`, kept in the page while closed).
 * - Target and dropdown are wrapped in a `display: contents` `<div>`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Combobox as KitCombobox } from "@effect/ui-kit"
import type { BoxProps, StylesApiProps, ThemeProps } from "../core/styles.ts"
import { useProps } from "../core/styles.ts"
import {
  type ComboboxData,
  type ComboboxDropdownProps,
  type ComboboxItem,
  ComboboxChevron,
  comboboxPlacement,
  defaultOptionsFilter,
  flattenComboboxData,
  getParsedComboboxData,
  type KitComboboxParts,
  OptionsDropdown
} from "./Combobox.ts"
import {
  deriveInputId,
  type InputBaseSelector,
  type InputFrameProps,
  type InputSize,
  type InputVariant,
  type InputWrapperProps,
  renderInputBase
} from "./Input.ts"

export type SelectSelector =
  | InputBaseSelector
  | "dropdown"
  | "options"
  | "option"
  | "empty"
  | "group"
  | "groupLabel"

export interface SelectOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer" | "multiline">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<SelectSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  readonly data: ComboboxData
  /** The selected value, `null` for none. The caller owns it. */
  readonly value: string | null
  readonly onChange?: ((value: string | null) => Msg | undefined) | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  readonly searchable?: boolean | undefined
  /** The search text when `searchable`; the selected label when left out. */
  readonly searchValue?: string | undefined
  readonly onSearchChange?: ((search: string) => Msg | undefined) | undefined
  /** `true` by default. */
  readonly allowDeselect?: boolean | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  /** `true` by default. */
  readonly withCheckIcon?: boolean | undefined
  readonly withAlignedLabels?: boolean | undefined
  /** `left` by default. */
  readonly checkIconPosition?: "left" | "right" | undefined
  readonly maxDropdownHeight?: number | string | undefined
  readonly limit?: number | undefined
  readonly comboboxProps?: ComboboxDropdownProps | undefined
  readonly renderOption?: ((input: { readonly option: ComboboxItem; readonly checked: boolean }) => View.Input<Msg>) | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly chevronColor?: string | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly "aria-label"?: string | undefined
}

const defaultProps: Partial<SelectOptions<unknown>> = {
  withCheckIcon: true,
  allowDeselect: true,
  checkIconPosition: "left"
}

export const Select = <Msg>(h: Html.H<Msg>, options: SelectOptions<Msg>) => {
  const props = useProps("Select", defaultProps as Partial<SelectOptions<Msg>>, options)
  const { theme, searchable, disabled, readOnly } = props
  const parsed = getParsedComboboxData(props.data)
  const items = flattenComboboxData(parsed)
  const selected = props.value === null ? undefined : items.find((item) => item.value === props.value)
  const search = searchable ? props.searchValue ?? selected?.label ?? "" : selected?.label ?? ""
  const filtered = searchable && selected?.label !== search
    ? defaultOptionsFilter(parsed, search, props.limit)
    : props.limit === undefined
    ? parsed
    : defaultOptionsFilter(parsed, "", props.limit)
  const inputId = deriveInputId(h, "Select", props)
  const hasLabel = props.label !== undefined && props.label !== null && props.label !== false
  return KitCombobox(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      open: props.dropdownOpened && readOnly !== true && disabled !== true,
      inputValue: search,
      items,
      filteredItems: flattenComboboxData(filtered),
      value: props.value,
      disabled,
      readOnly,
      openOnInputClick: true,
      modal: false,
      id: inputId,
      ...comboboxPlacement(props.comboboxProps)
    },
    onEmit: {
      RequestedOpen: () => (props.dropdownOpened ? undefined : props.onDropdownOpen),
      RequestedClose: () => (props.dropdownOpened ? props.onDropdownClose : undefined),
      Picked: ({ value }) =>
        typeof value === "string"
          ? props.onChange?.(props.allowDeselect !== false && value === props.value ? null : value)
          : undefined,
      RequestedInputValue: ({ inputValue }) => (searchable ? props.onSearchChange?.(inputValue) : undefined),
      Highlighted: () => undefined,
      Settled: () => undefined
    },
    view: (parts) => {
      const kit = parts as unknown as KitComboboxParts
      const field = kit.input(h.input)
      const { root } = renderInputBase(h, field, {
        ...props,
        size: props.size ?? "sm",
        rightSection: props.rightSection ??
          ComboboxChevron(h, { size: props.size, error: props.error, color: props.chevronColor, theme, unstyled: props.unstyled }),
        rightSectionPointerEvents: props.rightSectionPointerEvents ?? "none",
        pointer: !searchable,
        readOnly: readOnly || !searchable,
        id: inputId
      } as any, {
        staticSelector: "Select",
        frame: { pointer: !searchable },
        fieldAttrs: {
          placeholder: props.placeholder,
          readonly: readOnly || !searchable ? "" : undefined,
          "aria-haspopup": "listbox",
          autocomplete: "off",
          "data-expanded": props.dropdownOpened ? "true" : undefined,
          "data-mantine-stop-propagation": props.dropdownOpened ? "true" : undefined,
          "aria-label": hasLabel ? undefined : props["aria-label"]
        }
      })
      const dropdown = OptionsDropdown(h, kit, {
        staticSelector: "Select",
        theme,
        unstyled: props.unstyled,
        classNames: props.classNames,
        styles: props.styles,
        size: props.size,
        comboboxProps: props.comboboxProps,
        data: filtered,
        value: props.value,
        withCheckIcon: props.withCheckIcon,
        withAlignedLabels: props.withAlignedLabels,
        checkIconPosition: props.checkIconPosition,
        nothingFoundMessage: props.nothingFoundMessage,
        maxDropdownHeight: props.maxDropdownHeight,
        hidden: readOnly === true || disabled === true,
        hiddenWhenEmpty: props.nothingFoundMessage === undefined,
        renderOption: props.renderOption
      })
      const hidden = h.input.attrs({
        type: "hidden",
        value: props.value ?? "",
        name: props.name,
        form: props.form,
        disabled: disabled ? "" : undefined
      })
      return h.div.style({ display: "contents" }).children(root, dropdown, hidden)
    }
  })
}

