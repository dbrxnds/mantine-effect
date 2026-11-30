/**
 * Autocomplete — Mantine `Autocomplete` on Effect UI, built on the
 * `@effect/ui-kit` headless `Autocomplete`, drawn with Mantine's
 * `InputBase` (from `Input.ts`) and options dropdown (from `Combobox.ts`).
 *
 * Upstream: `@mantine/core/components/Autocomplete`. Same DOM (`InputWrapper`
 * root, `Input` wrapper, a free-text `<input>`; then the dropdown of
 * suggestions filtered by the text, hidden while nothing matches), classes,
 * data attributes and CSS variables.
 *
 * The text is the value, and the caller owns it and the dropdown's state:
 *
 *   Autocomplete(h, {
 *     label: "City",
 *     data: ["Paris", "Lyon", "Nantes"],
 *     value: model.city,
 *     onChange: (city) => Msg.UpdatedCity({ city }),
 *     dropdownOpened: model.cityOpen,
 *     onDropdownOpen: Msg.RequestedOpenCity(),
 *     onDropdownClose: Msg.RequestedCloseCity()
 *   })
 *
 * Typing and picking a suggestion (which asks for its label) both come back
 * through `onChange`; `onOptionSubmit` also hears the picked value.
 *
 * Declared divergences:
 * - Controlled only: `dropdownOpened` lives in the caller (no
 *   `defaultDropdownOpened`/`defaultValue`).
 * - The input is the kit's combobox (`role="combobox"`, `aria-*`, the kit's
 *   data attributes); keyboard and highlight are the kit's.
 *   `selectFirstOptionOnChange`, `autoSelectOnBlur`, `clearable` and a
 *   custom `filter` function aren't ported (Mantine's default filter is).
 * - The dropdown: see `Combobox.ts` (top layer, kit positioner, native
 *   scrolling instead of `ScrollArea`, kept in the page while closed).
 * - Input and dropdown are wrapped in a `display: contents` `<div>`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Autocomplete as KitAutocomplete } from "@effect/ui-kit"
import type { BoxProps, StylesApiProps, ThemeProps } from "../core/styles.ts"
import { useProps } from "../core/styles.ts"
import {
  type ComboboxData,
  type ComboboxDropdownProps,
  type ComboboxItem,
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

export type AutocompleteSelector = InputBaseSelector | "dropdown" | "options" | "option" | "empty" | "group" | "groupLabel"

export interface AutocompleteOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer" | "multiline">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<AutocompleteSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  readonly data: ComboboxData
  /** The input's text. The caller owns it. */
  readonly value: string
  readonly onChange?: ((value: string) => Msg | undefined) | undefined
  /** Sent with the picked option's value, in place of `onChange`, when given. */
  readonly onOptionSubmit?: ((value: string) => Msg | undefined) | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  readonly maxDropdownHeight?: number | string | undefined
  readonly limit?: number | undefined
  readonly comboboxProps?: ComboboxDropdownProps | undefined
  readonly renderOption?: ((input: { readonly option: ComboboxItem; readonly checked: boolean }) => View.Input<Msg>) | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly "aria-label"?: string | undefined
}

export const Autocomplete = <Msg>(h: Html.H<Msg>, options: AutocompleteOptions<Msg>) => {
  const props = useProps("Autocomplete", null, options)
  const { theme, disabled, readOnly } = props
  const parsed = getParsedComboboxData(props.data)
  const items = flattenComboboxData(parsed)
  const filtered = defaultOptionsFilter(parsed, props.value, props.limit)
  const inputId = deriveInputId(h, "Autocomplete", props)
  const hasLabel = props.label !== undefined && props.label !== null && props.label !== false
  return KitAutocomplete(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      open: props.dropdownOpened && readOnly !== true && disabled !== true,
      value: props.value,
      items,
      filteredItems: flattenComboboxData(filtered),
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
      Updated: ({ reason, value }) => {
        // A pick (press or Enter) asks for the option's label.
        const picked = reason === "input-change" || reason === "input-clear"
          ? undefined
          : items.find((item) => item.label === value)
        if (picked !== undefined && props.onOptionSubmit !== undefined) return props.onOptionSubmit(picked.value)
        return props.onChange?.(value)
      },
      Highlighted: () => undefined,
      Settled: () => undefined
    },
    view: (parts) => {
      const kit = parts as unknown as KitComboboxParts
      const { root } = renderInputBase(h, kit.input(h.input), {
        ...props,
        size: props.size ?? "sm",
        id: inputId
      } as any, {
        staticSelector: "Autocomplete",
        fieldAttrs: {
          placeholder: props.placeholder,
          name: props.name,
          readonly: readOnly ? "" : undefined,
          "aria-haspopup": "listbox",
          autocomplete: "off",
          "data-expanded": props.dropdownOpened ? "true" : undefined,
          "data-mantine-stop-propagation": props.dropdownOpened ? "true" : undefined,
          "aria-label": hasLabel ? undefined : props["aria-label"]
        }
      })
      const dropdown = OptionsDropdown(h, kit, {
        staticSelector: "Autocomplete",
        theme,
        unstyled: props.unstyled,
        classNames: props.classNames,
        styles: props.styles,
        size: props.size,
        comboboxProps: props.comboboxProps,
        data: filtered,
        value: null,
        maxDropdownHeight: props.maxDropdownHeight,
        hidden: readOnly === true || disabled === true,
        hiddenWhenEmpty: true,
        renderOption: props.renderOption
      })
      return h.div.style({ display: "contents" }).children(root, dropdown)
    }
  })
}
