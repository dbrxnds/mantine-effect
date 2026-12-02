/**
 * ComboboxPopover — Mantine 9 `ComboboxPopover` (and
 * `ComboboxPopover.Target`) on Effect UI: a list of options in a dropdown
 * opened by any target, with an optional search field in the dropdown.
 * Built on Mantine's `Combobox` (`Combobox.ts`, on the `@effect/ui-kit`
 * headless `Combobox`).
 *
 * Upstream: `@mantine/core/components/ComboboxPopover`. Same DOM (the
 * caller's target, then the dropdown: `Combobox.Search` with
 * `placeholder="Search..."` when `searchable`, `Combobox.Options` around
 * Mantine's `ScrollArea.Autosize` with the options and groups, the empty
 * message; then the hidden input), classes (`mantine-ComboboxPopover-*`),
 * data attributes and CSS variables.
 *
 * The caller owns the value (one, or a list with `multiple`), whether the
 * dropdown is open and the search text; the target is given the combobox:
 *
 *   ComboboxPopover(h, {
 *     data: ["React", "Svelte"],
 *     value: model.framework,
 *     onChange: (value) => Msg.PickedFramework({ value }),
 *     dropdownOpened: model.open,
 *     onDropdownOpen: Msg.RequestedOpenFramework(),
 *     onDropdownClose: Msg.RequestedCloseFramework(),
 *     children: (combobox) => ComboboxPopoverTarget(combobox, Button(h, {}).children("Pick"))
 *   })
 *
 * A press on the target toggles the dropdown; Enter and the arrows open it,
 * Space toggles it, the arrows walk the options and Enter picks, from the
 * target (which keeps focus) or the search field (focused on open). A pick
 * sends `onOptionSubmit`, asks for the new value (`null` for the checked
 * option with `allowDeselect`, the toggled list with `multiple`) and,
 * without `multiple`, asks to close; with `searchable` it then asks for the
 * empty search.
 *
 * Declared divergences:
 * - State ownership: `value`, `dropdownOpened` and `searchValue` are
 *   controlled (no `defaultValue`, `defaultDropdownOpened`,
 *   `defaultSearchValue`).
 * - Composition: `children` is a function of the combobox (React context),
 *   and the target is marked with `ComboboxPopoverTarget(combobox, element)`.
 * - Popups use the top layer through the kit (see `Combobox.ts`): the
 *   target is the kit's trigger (`data-combobox-trigger`, its ARIA), the
 *   dropdown the kit's popup for a trigger (`role="dialog"`), and the search
 *   field the kit's input (with its `aria-expanded`).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ComboboxClasses } from "../core/classes.ts"
import { type StylesApiProps, type ThemeProps, useProps } from "../core/styles.ts"
import { CheckIcon } from "./Checkbox.ts"
import {
  Combobox,
  type ComboboxContext,
  type ComboboxData,
  ComboboxDropdown,
  type ComboboxDropdownProps,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxHiddenInput,
  type ComboboxItem,
  ComboboxOption,
  ComboboxOptions,
  type ComboboxScrollAreaProps,
  ComboboxSearch,
  type ComboboxSelector,
  ComboboxTarget,
  defaultOptionsFilter,
  flattenComboboxData,
  getOptionsLockup,
  getParsedComboboxData,
  isEmptyComboboxData,
  isOptionsGroup,
  type OptionsFilter,
  OptionsDropdown,
  type RenderOption
} from "./Combobox.ts"
import { present } from "./Input.ts"
import { ScrollAreaAutosize } from "./ScrollArea.ts"

export type ComboboxPopoverSelector = ComboboxSelector

export interface ComboboxPopoverOptions<Msg> extends StylesApiProps<ComboboxPopoverSelector>, ThemeProps {
  readonly key?: string | undefined
  readonly data: ComboboxData
  /** Several values can be checked; picking leaves the dropdown open. */
  readonly multiple?: boolean | undefined
  /** The checked value, `null` for none, or the checked values with `multiple`. The caller owns it. */
  readonly value: string | ReadonlyArray<string> | null
  readonly onChange?: ((value: string | ReadonlyArray<string> | null) => NoInfer<Msg> | undefined) | undefined
  /** Sent with the picked option's value, before `onChange`'s request. */
  readonly onOptionSubmit?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  readonly filter?: OptionsFilter | undefined
  readonly limit?: number | undefined
  readonly withScrollArea?: boolean | undefined
  /** `220` by default. */
  readonly maxDropdownHeight?: number | string | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly selectFirstOptionOnDropdownOpen?: boolean | undefined
  /** `true` by default. */
  readonly withCheckIcon?: boolean | undefined
  readonly withAlignedLabels?: boolean | undefined
  /** `left` by default. */
  readonly checkIconPosition?: "left" | "right" | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  /** A search field at the top of the dropdown filters the options. */
  readonly searchable?: boolean | undefined
  /** The search text. The caller owns it. */
  readonly searchValue?: string | undefined
  readonly onSearchChange?: ((search: string) => NoInfer<Msg> | undefined) | undefined
  /** `true` by default: picking the checked option asks for `null`. */
  readonly allowDeselect?: boolean | undefined
  readonly renderOption?: RenderOption<Msg> | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  /** `,` by default. */
  readonly hiddenInputValuesDivider?: string | undefined
  /** The target and anything else, given the combobox. */
  readonly children: (combobox: ComboboxContext<Msg>) => View.Input<Msg>
}

const defaultProps: Partial<ComboboxPopoverOptions<unknown>> = {
  withCheckIcon: true,
  allowDeselect: true,
  checkIconPosition: "left",
  hiddenInputValuesDivider: ","
}

/**
 * Mantine's `ComboboxPopover.Target`: marks the element that opens the
 * dropdown. A press toggles it.
 */
export const ComboboxPopoverTarget = <Msg, B extends { attrs(attributes: any): any }>(
  combobox: ComboboxContext<Msg>,
  element: B
): B => ComboboxTarget(combobox, element, { autoComplete: "off" })

const valuesOf = (value: string | ReadonlyArray<string> | null): ReadonlyArray<string> =>
  value === null ? [] : typeof value === "string" ? [value] : value

/** One option or group, as Mantine's `ComboboxPopover` `Option`. */
const renderOptions = <Msg>(
  combobox: ComboboxContext<Msg>,
  data: ReadonlyArray<ReturnType<typeof getParsedComboboxData>[number]>,
  options: {
    readonly values: ReadonlyArray<string>
    readonly withCheckIcon: boolean
    readonly withAlignedLabels: boolean
    readonly checkIconPosition: "left" | "right"
    readonly unstyled: boolean
    readonly renderOption: RenderOption<Msg> | undefined
  }
) => {
  const { h } = combobox
  const option = (item: ComboboxItem) => {
    const checked = options.values.includes(item.value)
    const check = options.withCheckIcon
      ? checked
        ? CheckIcon(h, { className: ComboboxClasses.optionsDropdownCheckIcon })
        : options.withAlignedLabels
        ? h.div.class(ComboboxClasses.optionsDropdownCheckPlaceholder)
        : null
      : null
    return ComboboxOption(combobox, {
      value: item.value,
      disabled: item.disabled,
      active: checked,
      className: options.unstyled ? undefined : ComboboxClasses.optionsDropdownOption,
      mod: { "data-reverse": options.checkIconPosition === "right", "data-checked": checked }
    }).children(
      ...(options.renderOption
        ? [options.renderOption({ option: item, checked })]
        : [
          options.checkIconPosition === "left" && check,
          h.span.children(item.label),
          options.checkIconPosition === "right" && check
        ])
    )
  }
  return data.map((item) =>
    isOptionsGroup(item) ? ComboboxGroup(combobox, { label: item.group }).children(item.items.map(option)) : option(item)
  )
}

export const ComboboxPopover = <Msg>(h: Html.H<Msg>, options: ComboboxPopoverOptions<Msg>) => {
  const props = useProps("ComboboxPopover", defaultProps as Partial<ComboboxPopoverOptions<Msg>>, options)
  const { theme } = props
  const multiple = props.multiple === true
  const searchable = props.searchable === true
  const parsed = getParsedComboboxData(props.data)
  const lockup = getOptionsLockup(parsed)
  const values = valuesOf(props.value)
  const search = props.searchValue ?? ""
  const filtered = searchable
    ? (props.filter ?? defaultOptionsFilter)({ options: parsed, search, limit: props.limit ?? Infinity })
    : parsed
  return Combobox(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    staticSelector: "ComboboxPopover",
    theme,
    classNames: props.classNames,
    styles: props.styles,
    unstyled: props.unstyled,
    returnFocus: true,
    ...props.comboboxProps,
    opened: props.dropdownOpened,
    onDropdownOpen: props.onDropdownOpen,
    onDropdownClose: props.onDropdownClose,
    onOptionSubmit: props.onOptionSubmit,
    onValueChange: (requested, reason) => {
      if (reason !== "item-press") return undefined
      if (multiple) return props.onChange?.(typeof requested === "string" ? [requested] : requested ?? [])
      const option = typeof requested === "string" ? lockup[requested] : undefined
      if (option === undefined) return undefined
      return props.onChange?.(props.allowDeselect !== false && option.value === props.value ? null : option.value)
    },
    items: flattenComboboxData(filtered),
    value: multiple ? values : values[0] ?? null,
    multiple,
    search,
    onSearchChange: (text) => (searchable ? props.onSearchChange?.(text) : undefined),
    selectFirstOptionOnDropdownOpen: props.selectFirstOptionOnDropdownOpen,
    targetType: "button",
    targetKeys: "button",
    resetOnClose: true,
    resetOnSearch: true,
    resetOnSubmit: multiple && searchable,
    clearSearchAfterSubmit: searchable,
    focusSearchOnOpen: searchable,
    closeOnOptionSubmit: !multiple,
    view: (combobox) => {
      const optionProps = {
        values,
        withCheckIcon: props.withCheckIcon !== false,
        withAlignedLabels: props.withAlignedLabels === true,
        checkIconPosition: props.checkIconPosition ?? "left",
        unstyled: props.unstyled === true,
        renderOption: props.renderOption
      } as const
      const dropdown = searchable
        ? (() => {
          const rendered = renderOptions(combobox, filtered, optionProps)
          const isEmpty = isEmptyComboboxData(filtered)
          return ComboboxDropdown(combobox, { mod: { "data-composed": true } }).children(
            ComboboxSearch(combobox, {
              placeholder: "Search...",
              leftSectionPointerEvents: "none",
              rightSectionPointerEvents: "none"
            }),
            ComboboxOptions(combobox).children(
              props.withScrollArea === false
                ? rendered
                : ScrollAreaAutosize(h, {
                  mah: props.maxDropdownHeight ?? 220,
                  type: "scroll",
                  scrollbarSize: "var(--combobox-padding)",
                  offsetScrollbars: "y",
                  theme,
                  ...props.scrollAreaProps,
                  children: rendered
                }),
              isEmpty && present(props.nothingFoundMessage) && ComboboxEmpty(combobox).children(props.nothingFoundMessage)
            )
          )
        })()
        : OptionsDropdown(combobox, {
          data: parsed,
          limit: props.limit,
          hiddenWhenEmpty: !present(props.nothingFoundMessage),
          withScrollArea: props.withScrollArea,
          maxDropdownHeight: props.maxDropdownHeight,
          filterOptions: false,
          value: props.value,
          checkIconPosition: props.checkIconPosition,
          withCheckIcon: props.withCheckIcon,
          withAlignedLabels: props.withAlignedLabels,
          nothingFoundMessage: props.nothingFoundMessage,
          unstyled: props.unstyled,
          renderOption: props.renderOption,
          scrollAreaProps: props.scrollAreaProps
        })
      const target = props.children(combobox)
      return [
        ...(Array.isArray(target) ? target : [target]) as View.Children<Msg, never>,
        dropdown,
        ComboboxHiddenInput(h, {
          name: props.name,
          value: props.value,
          form: props.form,
          valuesDivider: props.hiddenInputValuesDivider,
          attrs: props.hiddenInputProps
        })
      ]
    }
  })
}
