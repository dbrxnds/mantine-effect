/**
 * Autocomplete — Mantine `Autocomplete` on Effect UI: Mantine's `Combobox`
 * (from `Combobox.ts`, on the `@effect/ui-kit` headless `Combobox`), an
 * `InputBase` target (from `Input.ts`) and the `OptionsDropdown`.
 *
 * Upstream: `@mantine/core/components/Autocomplete`. Same DOM (`InputWrapper`
 * root, `Input` wrapper with the optional clear button, a free-text
 * `<input>`; then the dropdown of suggestions filtered by the text inside
 * Mantine's `ScrollArea.Autosize`, hidden while nothing matches), classes,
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
 * Typing, picking a suggestion (which asks for its label) and the clear
 * button (which asks for `""`) all come back through `onChange`;
 * `onOptionSubmit` hears the picked option's value first, and `onClear`
 * the clear button after its `onChange("")`.
 *
 * Declared divergences:
 * - State ownership (1): `value` and `dropdownOpened` are controlled (no
 *   `defaultValue`/`defaultDropdownOpened`).
 * - Composition (2), top layer (3), kit-owned attributes (5): see
 *   `Combobox.ts` (the kit's combobox on the input, top-layer dropdown, a
 *   `display: contents` wrapper around the target and the dropdown).
 */
import type { Html } from "@effect/ui/html"
import type { BoxProps, StylesApiProps, ThemeProps } from "../core/styles.ts"
import { useProps } from "../core/styles.ts"
import {
  Combobox,
  ComboboxClearButton,
  type ComboboxClearButtonProps,
  type ComboboxData,
  type ComboboxDropdownProps,
  type ComboboxScrollAreaProps,
  type ComboboxSelector,
  ComboboxTarget,
  filterOptionsData,
  flattenComboboxData,
  getComboboxLabelId,
  getOptionsLockup,
  getParsedComboboxData,
  inputClearSection,
  type OptionsFilter,
  OptionsDropdown,
  type RenderOption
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

export type AutocompleteSelector = InputBaseSelector | ComboboxSelector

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
  /** Sent with the picked option's value, before `onChange`'s request for its label. */
  readonly onOptionSubmit?: ((value: string) => Msg | undefined) | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  /** `220` by default. */
  readonly maxDropdownHeight?: number | string | undefined
  readonly withScrollArea?: boolean | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly floatingHeight?: "viewport" | number | undefined
  readonly limit?: number | undefined
  /** Mantine's `OptionsFilter`; the default keeps options whose label contains the text. */
  readonly filter?: OptionsFilter | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  readonly renderOption?: RenderOption<Msg> | undefined
  readonly selectFirstOptionOnChange?: boolean | undefined
  readonly selectFirstOptionOnDropdownOpen?: boolean | undefined
  /** When focus leaves, the highlighted option is picked. */
  readonly autoSelectOnBlur?: boolean | undefined
  /** Focus asks to open. `true` by default. */
  readonly openOnFocus?: boolean | undefined
  readonly clearable?: boolean | undefined
  readonly clearSectionMode?: "both" | "rightSection" | "clear" | undefined
  readonly clearButtonProps?: ComboboxClearButtonProps<Msg> | undefined
  readonly onClear?: NoInfer<Msg> | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly autoComplete?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly "aria-label"?: string | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
}

export const Autocomplete = <Msg>(h: Html.H<Msg>, options: AutocompleteOptions<Msg>) => {
  const props = useProps("Autocomplete", { size: "sm", openOnFocus: true } as Partial<AutocompleteOptions<Msg>>, options)
  const { theme, disabled, readOnly } = props
  const size = (props.size ?? "sm") as string
  const parsed = getParsedComboboxData(props.data)
  const lockup = getOptionsLockup(parsed)
  const filtered = filterOptionsData({ data: parsed, filter: props.filter, search: props.value, limit: props.limit })
  const inputId = deriveInputId(h, "Autocomplete", props)
  const labelId = getComboboxLabelId({ id: inputId, label: props.label, labelProps: props.labelProps, inputWrapperOrder: props.inputWrapperOrder })
  const canInteract = !readOnly && !disabled
  const clearable = props.clearable === true && props.value !== "" && !disabled && !readOnly
  return Combobox(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    staticSelector: "Autocomplete",
    theme,
    classNames: props.classNames as any,
    styles: props.styles as any,
    unstyled: props.unstyled,
    readOnly,
    size,
    floatingHeight: props.floatingHeight,
    keepMounted: props.autoSelectOnBlur,
    ...props.comboboxProps,
    opened: props.dropdownOpened,
    onDropdownOpen: props.onDropdownOpen,
    onDropdownClose: props.onDropdownClose,
    onOptionSubmit: props.onOptionSubmit,
    onValueChange: (requested, reason) => {
      if (reason !== "item-press" || typeof requested !== "string") return undefined
      const option = lockup[requested]
      return option === undefined ? undefined : props.onChange?.(option.label)
    },
    onClear: props.onClear,
    items: flattenComboboxData(filtered),
    search: props.value,
    onSearchChange: props.onChange,
    selectFirstOptionOnChange: props.selectFirstOptionOnChange,
    selectFirstOptionOnDropdownOpen: props.selectFirstOptionOnDropdownOpen,
    autoSelectOnBlur: props.autoSelectOnBlur,
    openOnInputClick: canInteract,
    closeOnOptionSubmit: true,
    id: inputId,
    view: (combobox) => {
      const opensOnFocus = props.openOnFocus !== false && canInteract && !props.dropdownOpened
      const target = ComboboxTarget(combobox, h.input, { autoComplete: props.autoComplete })
      const focused = opensOnFocus && props.onDropdownOpen !== undefined ? target.on("focus", props.onDropdownOpen) : target
      const withFocus = props.onFocus === undefined ? focused : focused.on("focus", props.onFocus)
      const field = props.onBlur === undefined ? withFocus : withFocus.on("blur", props.onBlur)
      const clearButton = combobox.kit.clear({
        element: ComboboxClearButton(h, { theme, inputSize: props.size, ...props.clearButtonProps }),
        keepMounted: true
      })
      const { root } = renderInputBase(h, field, {
        ...props,
        size,
        rightSection: inputClearSection(h, {
          clearable,
          clearSection: clearButton,
          rightSection: props.rightSection,
          size,
          mode: props.clearSectionMode
        }),
        id: inputId
      } as any, {
        staticSelector: "Autocomplete",
        fieldAttrs: {
          placeholder: props.placeholder,
          name: props.name,
          readonly: readOnly ? "" : undefined,
          "aria-label": labelId === undefined ? props["aria-label"] : undefined
        }
      })
      return [
        root,
        OptionsDropdown(combobox, {
          data: filtered,
          hidden: readOnly === true || disabled === true,
          hiddenWhenEmpty: true,
          withScrollArea: props.withScrollArea,
          maxDropdownHeight: props.maxDropdownHeight,
          unstyled: props.unstyled,
          labelId,
          "aria-label": labelId === undefined ? props["aria-label"] : undefined,
          renderOption: props.renderOption,
          scrollAreaProps: props.scrollAreaProps
        })
      ]
    }
  })
}
