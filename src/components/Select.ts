/**
 * Select — Mantine `Select` on Effect UI: Mantine's `Combobox` (from
 * `Combobox.ts`, on the `@effect/ui-kit` headless `Combobox`), an
 * `InputBase` target (from `Input.ts`) and the `OptionsDropdown`.
 *
 * Upstream: `@mantine/core/components/Select`. Same DOM (`InputWrapper` root
 * with label/description/error, `Input` wrapper with the chevron or the
 * clear button in the right section, a read-only `<input>` unless
 * `searchable`; then the dropdown with its options inside Mantine's
 * `ScrollArea.Autosize`; then the hidden input), classes, data attributes
 * and CSS variables.
 *
 * `ComboboxStore` (Mantine's `useCombobox`, in `Combobox.ts`) owns the
 * keyboard (arrows, Enter, Escape) and the highlight; the kit owns focus and
 * placement. The caller owns the value, whether the dropdown is open and,
 * when `searchable`, the search text:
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
 * (default), as Mantine's. `clearable` adds the clear button, which asks for
 * `null` (and `""` as the search) and sends `onClear`.
 *
 * Declared divergences:
 * - State ownership (1): `value`, `dropdownOpened` and `searchValue` (when
 *   searchable) are controlled; there's no `defaultValue`,
 *   `defaultDropdownOpened` or `defaultSearchValue`. When `searchValue` is
 *   left out the input shows the selected label. Mantine's ref of options
 *   once selected (`retainedSelectedOptions`, the label of a value dropped
 *   from `data`) isn't ported: the label shows while the option is in
 *   `data`.
 * - Composition (2), top layer (3), kit-owned attributes (5): see
 *   `Combobox.ts` (the kit's combobox on the input, top-layer dropdown, a
 *   `display: contents` wrapper around the target, the dropdown and the
 *   hidden input).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { BoxProps, StylesApiProps, ThemeProps } from "../core/styles.ts"
import { useProps } from "../core/styles.ts"
import {
  Combobox,
  ComboboxChevron,
  ComboboxClearButton,
  type ComboboxClearButtonProps,
  type ComboboxData,
  type ComboboxDropdownProps,
  type ComboboxItem,
  ComboboxHiddenInput,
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

export type SelectSelector = InputBaseSelector | ComboboxSelector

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
  /** Asks for a new value; the option is `null` with it. */
  readonly onChange?: ((value: string | null, option: ComboboxItem | null) => Msg | undefined) | undefined
  /** Sent with the picked option's value, before `onChange`'s request. */
  readonly onOptionSubmit?: ((value: string) => Msg | undefined) | undefined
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
  /** `220` by default. */
  readonly maxDropdownHeight?: number | string | undefined
  readonly withScrollArea?: boolean | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly floatingHeight?: "viewport" | number | undefined
  readonly limit?: number | undefined
  /** Mantine's `OptionsFilter`; the default keeps options whose label contains the search. */
  readonly filter?: OptionsFilter | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  readonly renderOption?: RenderOption<Msg> | undefined
  /** Typing highlights the first option. */
  readonly selectFirstOptionOnChange?: boolean | undefined
  /** Opening highlights the first option. */
  readonly selectFirstOptionOnDropdownOpen?: boolean | undefined
  /** When focus leaves, the highlighted option is picked. */
  readonly autoSelectOnBlur?: boolean | undefined
  /** Focus on a searchable select asks to open. `true` by default. */
  readonly openOnFocus?: boolean | undefined
  readonly clearable?: boolean | undefined
  /** `both` by default: the clear button beside the chevron. */
  readonly clearSectionMode?: "both" | "rightSection" | "clear" | undefined
  readonly clearButtonProps?: ComboboxClearButtonProps<Msg> | undefined
  /** Sent by the clear button, after `onChange(null)`'s request. */
  readonly onClear?: NoInfer<Msg> | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly autoComplete?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly chevronColor?: string | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly "aria-label"?: string | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
}

const defaultProps: Partial<SelectOptions<unknown>> = {
  size: "sm",
  withCheckIcon: true,
  allowDeselect: true,
  checkIconPosition: "left",
  openOnFocus: true
}

export const Select = <Msg>(h: Html.H<Msg>, options: SelectOptions<Msg>) => {
  const props = useProps("Select", defaultProps as Partial<SelectOptions<Msg>>, options)
  const { theme, searchable, disabled, readOnly } = props
  const size = (props.size ?? "sm") as string
  const parsed = getParsedComboboxData(props.data)
  const lockup = getOptionsLockup(parsed)
  const selected = props.value === null ? undefined : lockup[props.value]
  const search = searchable ? props.searchValue ?? selected?.label ?? "" : selected?.label ?? ""
  const inputId = deriveInputId(h, "Select", props)
  const labelId = getComboboxLabelId({ id: inputId, label: props.label, labelProps: props.labelProps, inputWrapperOrder: props.inputWrapperOrder })
  const canInteract = !readOnly && !disabled
  const filterOptions = searchable === true && selected?.label !== search
  const filtered = filterOptionsData({ data: parsed, filter: props.filter, search, limit: props.limit, filterOptions })
  const clearable = props.clearable === true && props.value !== null && !disabled && !readOnly
  const comboboxProps = props.comboboxProps ?? {}
  const chevron = ComboboxChevron(h, { size: props.size, error: props.error, unstyled: props.unstyled, color: props.chevronColor, theme })
  return Combobox(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    staticSelector: "Select",
    theme,
    classNames: props.classNames as any,
    styles: props.styles as any,
    unstyled: props.unstyled,
    readOnly,
    size,
    floatingHeight: props.floatingHeight,
    keepMounted: props.autoSelectOnBlur,
    ...comboboxProps,
    opened: props.dropdownOpened,
    onDropdownOpen: props.onDropdownOpen,
    onDropdownClose: props.onDropdownClose,
    onOptionSubmit: props.onOptionSubmit,
    onValueChange: (requested, reason) => {
      // A pick asks for the option (or `null` for the selected one with
      // `allowDeselect`), the clear button for `null`, autofill for the
      // option its text names. Mantine keeps the value on Escape and while
      // the search is emptied.
      if (reason === "escape-key" || reason === "input-clear") return undefined
      const value = typeof requested === "string" ? requested : null
      const option = value === null ? undefined : lockup[value]
      const next = option === undefined
        ? null
        : props.allowDeselect !== false && option.value === props.value
        ? null
        : option.value
      return next !== props.value ? props.onChange?.(next, next === null ? null : option ?? null) : undefined
    },
    onClear: props.onClear,
    items: flattenComboboxData(filtered),
    value: props.value,
    search,
    onSearchChange: (text) => (searchable ? props.onSearchChange?.(text) : undefined),
    targetKeys: searchable ? "input" : "button",
    activeOnOpen: true,
    resetOnClose: true,
    deferReset: true,
    openOnFocus: searchable === true && props.openOnFocus !== false && canInteract,
    resetOnSearch: true,
    closeOnBlur: true,
    valueSearch: selected?.label ?? "",
    blurSearch: selected?.label ?? "",
    selectFirstOptionOnChange: props.selectFirstOptionOnChange,
    selectFirstOptionOnDropdownOpen: props.selectFirstOptionOnDropdownOpen,
    autoSelectOnBlur: props.autoSelectOnBlur,
    openOnInputClick: canInteract,
    toggleOnInputClick: !searchable,
    closeOnOptionSubmit: true,
    id: inputId,
    view: (combobox) => {
      const target = ComboboxTarget(combobox, h.input, { autoComplete: props.autoComplete })
      const withFocus = props.onFocus === undefined ? target : target.on("focus", props.onFocus)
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
          defaultRightSection: chevron,
          size,
          mode: props.clearSectionMode
        }),
        rightSectionPointerEvents: props.rightSectionPointerEvents ?? "none",
        readOnly: readOnly || !searchable,
        id: inputId
      } as any, {
        staticSelector: "Select",
        frame: { pointer: !searchable },
        fieldAttrs: {
          placeholder: props.placeholder,
          readonly: readOnly || !searchable ? "" : undefined,
          "aria-label": labelId === undefined ? props["aria-label"] : undefined
        }
      })
      return [
        root,
        OptionsDropdown(combobox, {
          data: filtered,
          hidden: readOnly === true || disabled === true,
          hiddenWhenEmpty: props.nothingFoundMessage === undefined,
          withScrollArea: props.withScrollArea,
          maxDropdownHeight: props.maxDropdownHeight,
          value: props.value,
          checkIconPosition: props.checkIconPosition,
          withCheckIcon: props.withCheckIcon,
          withAlignedLabels: props.withAlignedLabels,
          nothingFoundMessage: props.nothingFoundMessage,
          unstyled: props.unstyled,
          labelId,
          "aria-label": labelId === undefined ? props["aria-label"] : undefined,
          renderOption: props.renderOption,
          scrollAreaProps: props.scrollAreaProps
        }),
        ComboboxHiddenInput(h, { value: props.value, name: props.name, form: props.form, disabled, attrs: props.hiddenInputProps })
      ]
    }
  })
}
