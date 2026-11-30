/**
 * Combobox — the parts of Mantine's `Combobox` that `Select` and
 * `Autocomplete` draw, on the `@effect/ui-kit` headless `Combobox` /
 * `Autocomplete` parts: the options dropdown (`OptionsDropdown`:
 * `Combobox.Dropdown > Combobox.Options > Combobox.Option…`, groups and the
 * empty message), `ComboboxChevron`, `CheckIcon`, Mantine's data parsing and
 * its default options filter.
 *
 * Upstream: `@mantine/core/components/Combobox`. Same classes (the dropdown
 * has Popover's and Combobox's, with the component's static selector, e.g.
 * `mantine-Select-dropdown`), data attributes (`data-combobox-option`,
 * `data-combobox-active` for the checked option, `data-combobox-selected`
 * for the highlighted one, `data-combobox-disabled`, `data-checked`,
 * `data-reverse`, `data-composed`, `data-hidden`) and CSS variables
 * (`--combobox-option-fz`, `--combobox-option-padding`, `--combobox-padding`,
 * `--combobox-chevron-*`).
 *
 * The free-standing compound `Combobox` (store, `Combobox.Target`,
 * `Combobox.Search`…) isn't ported: the kit's `Combobox` owns that state,
 * and `Select`/`Autocomplete` are the ports to use.
 *
 * Declared divergences:
 * - No `ScrollArea.Autosize`: the options list scrolls natively, with
 *   `max-height` (`maxDropdownHeight`, 220px by default) and
 *   `overflow-y: auto` inline on `mantine-*-options`.
 * - The dropdown is the kit's popup inside the kit's positioner, a
 *   `popover="manual"` element in the top layer (UA styles reset inline), so
 *   no portal, no Floating UI `top`/`left`/`z-index`, and `position:
 *   relative` inline on the dropdown. It stays in the page while closed.
 * - Options are the kit's items: the kit owns their ids, `aria-selected`,
 *   `data-selected`/`data-highlighted`, and the list's `role="listbox"`, id
 *   and `aria-labelledby`. Mantine's `value` attribute on each option div is
 *   kept, as Mantine leaks it.
 * - The empty message is the kit's `empty` part, a polite live region.
 * - `renderOption` takes the option and whether it's checked and returns
 *   the option's content, as Mantine's.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ComboboxClasses, PopoverClasses } from "../core/classes.ts"
import { getThemeColor } from "../core/color.ts"
import { applyBox, type BoxProps, createStyles, cx, type GetStyles, type StylesApiProps, type ThemeProps } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getRadius, getShadow, getSize, type MantineRadius, type MantineShadow, rem } from "../core/units.ts"
import { type DropdownConfig, type FloatingPosition, floatingDropdown, popoverReset, type PopoverWidth, toPlacement } from "./Popover.ts"

export interface ComboboxItem {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean | undefined
}

export interface ComboboxItemGroup<T = ComboboxItem | string> {
  readonly group: string
  readonly items: ReadonlyArray<T>
}

/** Mantine's `data`: strings, `{ value, label?, disabled? }` or groups of them. */
export type ComboboxData = ReadonlyArray<
  string | (Omit<ComboboxItem, "label"> & { readonly label?: string | undefined }) | ComboboxItemGroup<string | (Omit<ComboboxItem, "label"> & { readonly label?: string | undefined })>
>

export type ComboboxParsedItem = ComboboxItem | ComboboxItemGroup<ComboboxItem>

export const isOptionsGroup = (item: ComboboxParsedItem): item is ComboboxItemGroup<ComboboxItem> => "group" in item

const parseItem = (item: any): any =>
  typeof item === "string"
    ? { value: item, label: item }
    : "group" in item
    ? { group: item.group, items: item.items.map(parseItem) }
    : "label" in item && item.label !== undefined
    ? item
    : { value: item.value, label: item.value, disabled: item.disabled }

/** Mantine's `getParsedComboboxData`. */
export const getParsedComboboxData = (data: ComboboxData | undefined): ReadonlyArray<ComboboxParsedItem> =>
  (data ?? []).map(parseItem)

/** Every option, groups flattened, with its group: what the kit's `items` takes. */
export const flattenComboboxData = (
  data: ReadonlyArray<ComboboxParsedItem>
): ReadonlyArray<ComboboxItem & { readonly group?: string | undefined }> =>
  data.flatMap((item) => isOptionsGroup(item) ? item.items.map((option) => ({ ...option, group: item.group })) : [item])

/** Mantine's `defaultOptionsFilter`: label contains the trimmed search, up to `limit`. */
export const defaultOptionsFilter = (
  options: ReadonlyArray<ComboboxParsedItem>,
  search: string,
  limit: number = Infinity
): ReadonlyArray<ComboboxParsedItem> => {
  const parsedSearch = search.trim().toLowerCase()
  const result: Array<ComboboxParsedItem> = []
  for (const item of options) {
    if (result.length === limit) return result
    if (isOptionsGroup(item)) {
      result.push({
        group: item.group,
        items: defaultOptionsFilter(item.items, search, limit - result.length) as ReadonlyArray<ComboboxItem>
      })
    } else if (item.label.toLowerCase().includes(parsedSearch)) result.push(item)
  }
  return result
}

const isEmptyData = (data: ReadonlyArray<ComboboxParsedItem>): boolean =>
  data.length === 0 || data.every((item) => isOptionsGroup(item) && item.items.length === 0)

export type ComboboxSelector =
  | "dropdown"
  | "options"
  | "option"
  | "empty"
  | "group"
  | "groupLabel"
  | "optionsDropdownOption"
  | "optionsDropdownCheckIcon"

export const comboboxVars = (
  _: MantineTheme,
  { size, dropdownPadding }: { readonly size?: string | number | undefined; readonly dropdownPadding?: number | string | undefined }
) => ({
  options: {
    "--combobox-option-fz": getFontSize(size),
    "--combobox-option-padding": getSize(size, "combobox-option-padding")
  },
  dropdown: {
    "--combobox-padding": dropdownPadding === undefined ? undefined : rem(dropdownPadding),
    "--combobox-option-fz": getFontSize(size),
    "--combobox-option-padding": getSize(size, "combobox-option-padding")
  }
})

/** Mantine's `CheckIcon` (the 10×7 tick). */
const CheckIcon = <Msg>(h: Html.H<Msg>, options: { readonly className?: string | undefined; readonly size?: number | string | undefined } = {}) => {
  const svg = (options.className ? h.svg.class(options.className) : h.svg)
    .attrs({ viewBox: "0 0 10 7", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true" })
    .children(
      h.path.attrs({
        d: "M4 4.586L1.707 2.293A1 1 0 1 0 .293 3.707l3 3a.997.997 0 0 0 1.414 0l5-5A1 1 0 1 0 8.293.293L4 4.586z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )
  return options.size === undefined ? svg : svg.style({ width: rem(options.size), height: rem(options.size) })
}

export interface ComboboxChevronOptions extends ThemeProps, StylesApiProps<"chevron"> {
  readonly size?: string | number | undefined
  readonly color?: string | undefined
  readonly error?: unknown
}

/** Mantine's `ComboboxChevron`: the up/down chevron in a select's right section. */
export const ComboboxChevron = <Msg>(h: Html.H<Msg>, options: ComboboxChevronOptions = {}) => {
  const theme = options.theme
  const getStyles = createStyles<"chevron", ComboboxChevronOptions & BoxProps>({
    name: "ComboboxChevron",
    classes: { chevron: ComboboxClasses.chevron },
    props: options,
    rootSelector: "chevron",
    varsResolver: (t, { size, color }) => ({
      chevron: {
        "--combobox-chevron-size": getSize(size, "combobox-chevron-size"),
        "--combobox-chevron-color": color ? getThemeColor(color, t) : undefined
      }
    })
  })
  // Mantine's `mod: { error }` writes the error itself when it's a string.
  const error = options.error === undefined || options.error === null || options.error === false || options.error === ""
    ? undefined
    : typeof options.error === "string" || typeof options.error === "number"
    ? options.error
    : true
  return applyBox(h.svg, getStyles("chevron"), { size: options.size, mod: ["combobox-chevron", { error }], theme })
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .children(
      h.path.attrs({
        d: "M4.93179 5.43179C4.75605 5.60753 4.75605 5.89245 4.93179 6.06819C5.10753 6.24392 5.39245 6.24392 5.56819 6.06819L7.49999 4.13638L9.43179 6.06819C9.60753 6.24392 9.89245 6.24392 10.0682 6.06819C10.2439 5.89245 10.2439 5.60753 10.0682 5.43179L7.81819 3.18179C7.73379 3.0974 7.61933 3.04999 7.49999 3.04999C7.38064 3.04999 7.26618 3.0974 7.18179 3.18179L4.93179 5.43179ZM10.0682 9.56819C10.2439 9.39245 10.2439 9.10753 10.0682 8.93179C9.89245 8.75606 9.60753 8.75606 9.43179 8.93179L7.49999 10.8636L5.56819 8.93179C5.39245 8.75606 5.10753 8.75606 4.93179 8.93179C4.75605 9.10753 4.75605 9.39245 4.93179 9.56819L7.18179 11.8182C7.35753 11.9939 7.64245 11.9939 7.81819 11.8182L10.0682 9.56819Z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )
}

/** Mantine's `comboboxProps`: the Popover options of the dropdown. */
export interface ComboboxDropdownProps {
  /** `bottom` by default. */
  readonly position?: FloatingPosition | undefined
  /** `8` by default. */
  readonly offset?: number | undefined
  /** `target` by default. */
  readonly width?: PopoverWidth | undefined
  readonly radius?: MantineRadius | undefined
  readonly shadow?: MantineShadow | undefined
  readonly dropdownPadding?: number | string | undefined
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  readonly withArrow?: boolean | undefined
  /** Accepted for API parity; the top layer needs no z-index. */
  readonly zIndex?: number | string | undefined
}

/** The kit `Combobox`/`Autocomplete` parts the dropdown and input use. */
export interface KitComboboxParts {
  readonly open: boolean
  readonly side: string
  readonly align: string
  readonly highlighted: string | null
  readonly input: <B>(element: B) => B
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
  readonly list: <B>(element: B) => B
  readonly item: <B>(options: { readonly element: B; readonly value: string }) => B
  readonly empty: <B>(element: B) => B
}

/** The kit placement props for Mantine's `comboboxProps`. */
export const comboboxPlacement = (props: ComboboxDropdownProps | undefined) => {
  const { side, align } = toPlacement(props?.position, "bottom")
  return {
    side,
    align,
    sideOffset: props?.offset ?? 8,
    positionMethod: props?.floatingStrategy === "fixed" ? ("fixed" as const) : ("absolute" as const)
  }
}

export interface OptionsDropdownOptions<Msg> {
  /** The component whose static classes the parts get (`Select`, `Autocomplete`). */
  readonly staticSelector: string
  readonly theme: MantineTheme
  readonly unstyled?: boolean | undefined
  readonly classNames?: Partial<Record<string, string>> | undefined
  readonly styles?: Partial<Record<string, Html.Style>> | undefined
  readonly size?: string | number | undefined
  readonly comboboxProps?: ComboboxDropdownProps | undefined
  /** The (filtered) options to draw. */
  readonly data: ReadonlyArray<ComboboxParsedItem>
  readonly value: string | ReadonlyArray<string> | null
  readonly withCheckIcon?: boolean | undefined
  readonly withAlignedLabels?: boolean | undefined
  readonly checkIconPosition?: "left" | "right" | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  readonly maxDropdownHeight?: number | string | undefined
  /** Hides the dropdown (`data-hidden`), as Mantine for a read-only or disabled select. */
  readonly hidden?: boolean | undefined
  readonly hiddenWhenEmpty?: boolean | undefined
  readonly renderOption?: ((input: { readonly option: ComboboxItem; readonly checked: boolean }) => View.Input<Msg>) | undefined
}

/**
 * Mantine's `OptionsDropdown` on the kit's popup, list and items, inside
 * the kit's positioner.
 */
export const OptionsDropdown = <Msg>(h: Html.H<Msg>, kit: KitComboboxParts, options: OptionsDropdownOptions<Msg>) => {
  const { theme, staticSelector } = options
  const size = options.size ?? "sm"
  const comboboxProps = options.comboboxProps ?? {}
  const unstyled = options.unstyled === true
  const getStyles = createStyles<ComboboxSelector, StylesApiProps<ComboboxSelector> & ThemeProps & BoxProps & { size?: string | number | undefined; dropdownPadding?: number | string | undefined }>({
    name: staticSelector,
    classes: ComboboxClasses,
    props: { theme, unstyled, classNames: options.classNames, styles: options.styles, size, dropdownPadding: comboboxProps.dropdownPadding },
    varsResolver: comboboxVars
  })
  const getPopoverStyles = createStyles<"dropdown" | "arrow", ThemeProps & BoxProps & StylesApiProps<"dropdown" | "arrow">>({
    name: "Popover",
    classes: PopoverClasses,
    props: { theme, unstyled },
    rootSelector: "dropdown",
    varsResolver: () => ({
      dropdown: {
        "--popover-radius": comboboxProps.radius === undefined ? undefined : getRadius(comboboxProps.radius),
        "--popover-shadow": getShadow(comboboxProps.shadow)
      }
    })
  })
  const config: DropdownConfig = {
    theme,
    getStyles: ((selector: "dropdown" | "arrow", opts: any = {}) => {
      const own = getPopoverStyles(selector, opts)
      if (selector !== "dropdown") return own
      const combobox = getStyles("dropdown")
      return { ...own, className: cx(own.className, combobox.className), style: { ...own.style, ...combobox.style } }
    }) as GetStyles<any>,
    width: comboboxProps.width ?? "target",
    floatingStrategy: comboboxProps.floatingStrategy,
    withArrow: comboboxProps.withArrow,
    arrowSize: 7,
    arrowOffset: 5,
    arrowRadius: 0,
    arrowPosition: "side"
  }
  const isEmpty = isEmptyData(options.data)
  const hidden = options.hidden === true || (options.hiddenWhenEmpty === true && isEmpty)
  const values = options.value === null ? [] : typeof options.value === "string" ? [options.value] : options.value
  const checkIconPosition = options.checkIconPosition ?? "left"

  const option = (item: ComboboxItem) => {
    const checked = values.includes(item.value)
    const check = options.withCheckIcon
      ? checked
        ? CheckIcon(h, { className: unstyled ? undefined : ComboboxClasses.optionsDropdownCheckIcon })
        : options.withAlignedLabels
        ? h.div.class(ComboboxClasses.optionsDropdownCheckPlaceholder)
        : null
      : null
    const styles = getStyles("option", { className: unstyled ? undefined : ComboboxClasses.optionsDropdownOption })
    const content = options.renderOption
      ? [options.renderOption({ option: item, checked })]
      : [checkIconPosition === "left" && check, h.span.children(item.label), checkIconPosition === "right" && check]
    return kit.item({
      element: applyBox(h.div, styles, {
        mod: [
          "combobox-option",
          {
            "combobox-active": checked,
            "combobox-disabled": item.disabled,
            "combobox-selected": kit.highlighted === item.value
          },
          { "data-reverse": checkIconPosition === "right", "data-checked": checked }
        ],
        theme,
        attrs: { value: item.value }
      }).children(...content),
      value: item.value
    })
  }

  const listStyles = getStyles("options")
  const list = kit.list(
    applyBox(h.div, {
      ...listStyles,
      style: { ...listStyles.style, maxHeight: rem(options.maxDropdownHeight ?? 220), overflowY: "auto" }
    }, { theme })
  ).children(
    options.data.map((item) =>
      isOptionsGroup(item)
        ? applyBox(h.div, getStyles("group"), { theme, attrs: { role: "group" } }).children(
          applyBox(h.div, getStyles("groupLabel"), { theme }).children(item.group),
          item.items.map(option)
        )
        : option(item)
    ),
    isEmpty && options.nothingFoundMessage !== undefined && options.nothingFoundMessage !== null &&
      kit.empty(applyBox(h.div, getStyles("empty"), { theme })).children(options.nothingFoundMessage)
  )

  return floatingDropdown(h, config, {
    side: kit.side,
    align: kit.align,
    popup: kit.popup,
    arrow: kit.arrow,
    wrap: (popup) => kit.positioner(h.div.attr("style", popoverReset)).children(popup as any)
  }, { mod: { "data-composed": true, "data-hidden": hidden } }).children(list)
}
