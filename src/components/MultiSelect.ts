/**
 * MultiSelect — Mantine `MultiSelect` on Effect UI: Mantine's `Combobox`
 * (from `Combobox.ts`, on the `@effect/ui-kit` headless `Combobox` with
 * `multiple`), a `PillsInput` with a `Pill` per value and the
 * `OptionsDropdown`.
 *
 * Upstream: `@mantine/core/components/MultiSelect`. Same DOM (`InputWrapper`
 * root, `Input` wrapper with the chevron or clear button, the pills box
 * holding a `PillGroup` of pills and the field; then the dropdown inside
 * Mantine's `ScrollArea.Autosize`; then the hidden input with the values
 * joined), classes (`mantine-MultiSelect-pill`, `-pillsList`,
 * `-inputField`…), data attributes and CSS variables.
 *
 * The caller owns the values, the dropdown's state and the search text:
 *
 *   MultiSelect(h, {
 *     label: "Frameworks",
 *     data: ["React", "Svelte", "Effect UI"],
 *     value: model.frameworks,
 *     onChange: (value) => Msg.PickedFrameworks({ value }),
 *     dropdownOpened: model.open,
 *     onDropdownOpen: Msg.RequestedOpenFrameworks(),
 *     onDropdownClose: Msg.RequestedCloseFrameworks(),
 *     searchable: true,
 *     searchValue: model.search,
 *     onSearchChange: (search) => Msg.UpdatedFrameworksSearch({ search })
 *   })
 *
 * Picking an option toggles it (`onChange` with the whole new list, then
 * `onRemove` for an unpicked one, or `onMaxValues` once `maxValues` are
 * picked); a pick empties the search (`clearSearchOnChange`), and so does a
 * blur. Backspace in an empty field removes the last value (`onRemove`, then
 * `onChange`); a pill's remove button sends `onChange`, then `onRemove`. The
 * clear button sends `onClear`, then asks for `[]` and `""`.
 *
 * Declared divergences:
 * - State ownership: `value`, `dropdownOpened` and `searchValue` are
 *   controlled (no `default*`). `renderPill` gets one remove message in
 *   place of Mantine's `onRemove` function: `onChange` with the value left
 *   out (or `onRemove(value)` when there is no `onChange`).
 * - Composition and popups: see `Combobox.ts` (the kit's input group is the
 *   pills box and its input the field; top-layer dropdown; a `display:
 *   contents` wrapper around the box, the dropdown and the hidden input).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { type BoxProps, createStyles, type StylesApiProps, type ThemeProps, useProps } from "../core/styles.ts"
import {
  Combobox,
  ComboboxChevron,
  ComboboxClearButton,
  type ComboboxClearButtonProps,
  type ComboboxData,
  type ComboboxDropdownProps,
  ComboboxHiddenInput,
  type ComboboxItem,
  type ComboboxParsedItem,
  type ComboboxScrollAreaProps,
  type ComboboxSelector,
  filterOptionsData,
  flattenComboboxData,
  getComboboxLabelId,
  getOptionsLockup,
  getParsedComboboxData,
  inputClearSection,
  isOptionsGroup,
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
  type InputWrapperProps
} from "./Input.ts"
import { Pill, PillGroup } from "./Pill.ts"
import { PillsInput, PillsInputField, PillsInputRequests, PillsInputRequestsEvents } from "./PillsInput.ts"

export type MultiSelectSelector = InputBaseSelector | ComboboxSelector | "pill" | "pillsList" | "inputField"

const normalizeValue = (value: string) => value.trim().toLowerCase()

/** Mantine's `filterPickedValues`: the options not picked yet. */
export const filterPickedValues = (
  data: ReadonlyArray<ComboboxParsedItem>,
  value: ReadonlyArray<string>
): ReadonlyArray<ComboboxParsedItem> => {
  const picked = value.map(normalizeValue)
  return data.reduce<Array<ComboboxParsedItem>>((acc, item) => {
    if (isOptionsGroup(item)) {
      acc.push({ group: item.group, items: item.items.filter((option) => !picked.includes(normalizeValue(option.value))) })
    } else if (!picked.includes(normalizeValue(item.value))) acc.push(item)
    return acc
  }, [])
}

/** What `renderPill` gets. */
export interface MultiSelectRenderPillInput<Msg> {
  readonly option: ComboboxItem | undefined
  readonly value: string
  /** The message that removes this value. */
  readonly onRemove: Msg | undefined
  readonly disabled: boolean | undefined
}

export interface MultiSelectOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer" | "multiline" | "withAria">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<MultiSelectSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  readonly data: ComboboxData
  /** The picked values. The caller owns them. */
  readonly value: ReadonlyArray<string>
  readonly onChange?: ((value: ReadonlyArray<string>) => Msg | undefined) | undefined
  readonly onOptionSubmit?: ((value: string) => Msg | undefined) | undefined
  /** A value was removed by Backspace (or by a pill, without `onChange`). */
  readonly onRemove?: ((value: string) => Msg | undefined) | undefined
  /** Sent instead of a pick once `maxValues` are picked. */
  readonly onMaxValues?: NoInfer<Msg> | undefined
  /** `Infinity` by default. */
  readonly maxValues?: number | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  readonly searchable?: boolean | undefined
  /** The search text. The caller owns it; `""` when left out. */
  readonly searchValue?: string | undefined
  readonly onSearchChange?: ((search: string) => Msg | undefined) | undefined
  /** `true` by default: a pick asks for an empty search. */
  readonly clearSearchOnChange?: boolean | undefined
  readonly hidePickedOptions?: boolean | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  /** `true` by default. */
  readonly withCheckIcon?: boolean | undefined
  readonly withAlignedLabels?: boolean | undefined
  /** `left` by default. */
  readonly checkIconPosition?: "left" | "right" | undefined
  readonly maxDropdownHeight?: number | string | undefined
  readonly withScrollArea?: boolean | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly floatingHeight?: "viewport" | number | undefined
  readonly limit?: number | undefined
  readonly filter?: OptionsFilter | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  readonly renderOption?: RenderOption<Msg> | undefined
  readonly renderPill?: ((input: MultiSelectRenderPillInput<Msg>) => View.Input<Msg>) | undefined
  readonly selectFirstOptionOnChange?: boolean | undefined
  readonly selectFirstOptionOnDropdownOpen?: boolean | undefined
  /** Focus on a searchable select asks to open. `true` by default. */
  readonly openOnFocus?: boolean | undefined
  readonly clearable?: boolean | undefined
  readonly clearSectionMode?: "both" | "rightSection" | "clear" | undefined
  readonly clearButtonProps?: ComboboxClearButtonProps<Msg> | undefined
  readonly onClear?: NoInfer<Msg> | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** `,` by default. */
  readonly hiddenInputValuesDivider?: string | undefined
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

const defaultProps: Partial<MultiSelectOptions<unknown>> = {
  maxValues: Infinity,
  withCheckIcon: true,
  checkIconPosition: "left",
  hiddenInputValuesDivider: ",",
  clearSearchOnChange: true,
  openOnFocus: true,
  size: "sm"
}

const clearSectionOffset: Record<string, number> = { xs: 41, sm: 50, md: 60, lg: 72, xl: 89 }

export const MultiSelect = <Msg>(h: Html.H<Msg>, options: MultiSelectOptions<Msg>) => {
  const props = useProps("MultiSelect", defaultProps as Partial<MultiSelectOptions<Msg>>, options)
  const { theme, searchable, disabled, readOnly } = props
  const size = (props.size ?? "sm") as string
  const values = props.value
  const search = props.searchValue ?? ""
  const maxValues = props.maxValues ?? Infinity
  const parsed = getParsedComboboxData(props.data)
  const lockup = getOptionsLockup(parsed)
  const inputId = deriveInputId(h, "MultiSelect", props)
  const labelId = getComboboxLabelId({ id: inputId, label: props.label, labelProps: props.labelProps, inputWrapperOrder: props.inputWrapperOrder })
  const canInteract = !readOnly && !disabled
  const shown = props.hidePickedOptions ? filterPickedValues(parsed, values) : parsed
  const filtered = filterOptionsData({ data: shown, filter: props.filter, search, limit: props.limit, filterOptions: searchable === true })
  const clearable = props.clearable === true && values.length > 0 && !disabled && !readOnly
  const getStyles = createStyles<"pill" | "pillsList" | "inputField", typeof props>({
    name: "MultiSelect",
    classes: {},
    props
  })
  const removeMessage = (item: string) => {
    const next = values.filter((v) => v !== item)
    return props.onChange !== undefined ? props.onChange(next) : props.onRemove?.(item)
  }
  const keyed = props.key === undefined ? {} : { key: props.key }

  // The headless relay's closure is typed loosely; what it returns is the Combobox.
  return PillsInputRequests(h, {
    ...keyed,
    onEmit: {
      RequestedValue: ({ value }) => props.onChange?.(value),
      RequestedSearch: ({ search }) => props.onSearchChange?.(search),
      Removed: ({ value }) => props.onRemove?.(value),
      Duplicated: () => undefined,
      ReachedMax: () => props.onMaxValues,
      Submitted: () => undefined,
      RequestedOpen: () => props.onDropdownOpen,
      RequestedClose: () => undefined
    },
    view: (requests) =>
      Combobox(h, {
        ...keyed,
        staticSelector: "MultiSelect",
        theme,
        classNames: props.classNames as any,
        styles: props.styles as any,
        unstyled: props.unstyled,
        readOnly,
        size,
        floatingHeight: props.floatingHeight,
        ...props.comboboxProps,
        opened: props.dropdownOpened,
        onDropdownOpen: props.onDropdownOpen,
        onDropdownClose: props.onDropdownClose,
        onOptionSubmit: props.onOptionSubmit,
        onValueChange: (requested, reason) => {
          const next = requested === null ? [] : typeof requested === "string" ? [requested] : requested
          if (reason === "clear-press") return props.onChange?.([])
          if (reason !== "item-press" && reason !== "none") return undefined
          const added = next.filter((v) => !values.includes(v))
          if (added.length > 0 && values.length >= maxValues) return props.onMaxValues
          return props.onChange?.(next)
        },
        onClear: props.onClear,
        items: flattenComboboxData(filtered),
        value: values,
        multiple: true,
        search,
        onSearchChange: props.onSearchChange,
        onOptionRemove: props.onRemove,
        resetOnClose: true,
        resetOnSearch: true,
        resetOnSubmit: props.clearSearchOnChange !== false,
        clearSearchOnSubmit: props.clearSearchOnChange !== false,
        clearFirst: true,
        closeOnBlur: true,
        blurSearch: "",
        spaceToggles: !searchable && canInteract,
        openOnFocus: searchable === true && props.openOnFocus !== false && canInteract,
        selectFirstOptionOnChange: props.selectFirstOptionOnChange,
        selectFirstOptionOnDropdownOpen: props.selectFirstOptionOnDropdownOpen,
        openOnInputClick: canInteract,
        toggleOnInputClick: !searchable,
        id: inputId,
        view: (combobox) => {
          const pills = values.map((item) => {
            const option = lockup[item]
            const onRemove = removeMessage(item)
            if (props.renderPill) return props.renderPill({ option, value: item, onRemove, disabled })
            const pill = getStyles("pill")
            return Pill(h, {
              theme,
              withRemoveButton: !readOnly && option?.disabled !== true,
              // Mantine's pill `onRemove`: `onChange` without it, then `onRemove`.
              removePart: (button) =>
                requests.remove(button as any, [
                  PillsInputRequestsEvents.RequestedValue({ value: values.filter((v) => v !== item) }),
                  PillsInputRequestsEvents.Removed({ value: item })
                ]) as typeof button,
              unstyled: props.unstyled,
              disabled,
              // Mantine's PillGroup and PillsInput contexts.
              group: { size, disabled },
              variant: props.variant === "filled" ? "contrast" : undefined,
              className: pill.className,
              style: pill.style as Html.Style
            }).children(option?.label ?? item)
          })
          const list = getStyles("pillsList", {
            style: clearable ? { paddingInlineEnd: `${clearSectionOffset[size] ?? clearSectionOffset.sm}px` } : undefined
          })
          const inputField = getStyles("inputField")
          const clearButton = combobox.kit.clear({
            element: ComboboxClearButton(h, { theme, inputSize: props.size, ...props.clearButtonProps }),
            keepMounted: true
          })
          const box = PillsInput(h, {
            ...props,
            staticSelector: "MultiSelect",
            size,
            id: inputId,
            combobox,
            pointer: !searchable,
            rightSection: inputClearSection(h, {
              clearable,
              clearSection: clearButton,
              rightSection: props.rightSection,
              defaultRightSection: ComboboxChevron(h, { size: props.size, error: props.error, unstyled: props.unstyled, color: props.chevronColor, theme }),
              size,
              mode: props.clearSectionMode
            }),
            rightSectionPointerEvents: props.rightSectionPointerEvents ?? "none",
            attrs: { "data-expanded": props.dropdownOpened ? "true" : undefined },
            children: (pillsInput) =>
              PillGroup(h, { theme, size: pillsInput.size as string, disabled, unstyled: props.unstyled, className: list.className, style: list.style as Html.Style }).children(
                pills,
                PillsInputField(h, {
                  theme,
                  pillsInput,
                  unstyled: props.unstyled,
                  className: inputField.className,
                  style: inputField.style as Html.Style,
                  part: (field) =>
                    requests.field(field as any, {
                      keydown: (key) => {
                        const last = values[values.length - 1]
                        if (
                          key.key === "Backspace" && search.length === 0 && last !== undefined && !key.composing && !readOnly &&
                          lockup[last]?.disabled !== true
                        ) {
                          return [
                            PillsInputRequestsEvents.Removed({ value: last }),
                            PillsInputRequestsEvents.RequestedValue({ value: values.slice(0, -1) })
                          ]
                        }
                        return undefined
                      }
                    }) as any,
                  id: inputId,
                  placeholder: props.placeholder,
                  type: !searchable && !props.placeholder ? "hidden" : "visible",
                  value: search,
                  autoComplete: props.autoComplete,
                  disabled,
                  readOnly: readOnly || !searchable,
                  pointer: !searchable,
                  onFocus: props.onFocus,
                  onBlur: props.onBlur
                })
              )
          })
          return [
            box,
            OptionsDropdown(combobox, {
              data: filtered,
              hidden: readOnly === true || disabled === true,
              hiddenWhenEmpty: props.nothingFoundMessage === undefined,
              withScrollArea: props.withScrollArea,
              maxDropdownHeight: props.maxDropdownHeight,
              value: values,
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
            ComboboxHiddenInput(h, {
              value: values,
              valuesDivider: props.hiddenInputValuesDivider,
              name: props.name,
              form: props.form,
              disabled,
              attrs: props.hiddenInputProps
            })
          ]
        }
      })
  }) as unknown as ReturnType<typeof Combobox<Msg>>
}
