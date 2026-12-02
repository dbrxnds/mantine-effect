/**
 * Combobox — Mantine's `Combobox` and its parts on Effect UI, built on the
 * `@effect/ui-kit` headless `Combobox`, with the headless `Transition` for
 * the dropdown.
 *
 * Upstream: `@mantine/core/components/Combobox`. Same DOM, classes (the
 * dropdown has Popover's and Combobox's, with the component's static
 * selector, e.g. `mantine-Select-dropdown`), data attributes
 * (`data-combobox-option`, `data-combobox-active` for a checked option,
 * `data-combobox-selected` for the highlighted one, `data-combobox-disabled`,
 * `data-checked`, `data-reverse`, `data-composed`, `data-hidden`,
 * `data-expanded`, `data-floating-height`) and CSS variables
 * (`--combobox-option-fz`, `--combobox-option-padding`, `--combobox-padding`,
 * `--combobox-chevron-*`, `--popover-*`).
 *
 * Mantine's compound `Combobox` (a `useCombobox` store, then
 * `Combobox.Target`, `Combobox.Dropdown`, `Combobox.Options`,
 * `Combobox.Option`…) is `Combobox(h, { …, view })`: the caller owns
 * `opened` (the store's `dropdownOpened`), `ComboboxStore` owns the
 * highlighted option and the target's keyboard, the kit owns focus,
 * dismissal and placement, and `view` gets the combobox to hand to each
 * part:
 *
 *   Combobox(h, {
 *     opened: model.open,
 *     onDropdownOpen: Msg.RequestedOpenFruit(),
 *     onDropdownClose: Msg.RequestedCloseFruit(),
 *     onOptionSubmit: (value) => Msg.PickedFruit({ value }),
 *     items: fruits,
 *     search: model.text,
 *     onSearchChange: (text) => Msg.UpdatedFruitText({ text }),
 *     view: (combobox) => [
 *       ComboboxTarget(combobox, InputBase(h, { … })),
 *       ComboboxDropdown(combobox).children(
 *         ComboboxOptions(combobox).children(
 *           fruits.map((fruit) => ComboboxOption(combobox, { value: fruit.value }).children(fruit.label))
 *         )
 *       )
 *     ]
 *   })
 *
 * `ComboboxTarget` puts the kit's combobox on an `<input>` (or, with
 * `targetType: "button"`, its trigger on a `<button>`, and
 * `ComboboxSearch` is the input inside the dropdown). `ComboboxDropdownTarget`
 * marks the element the dropdown is placed against (a `PillsInput`) and
 * `ComboboxEventsTarget` the field inside it that gets the keyboard.
 *
 * `OptionsDropdown` is Mantine's dropdown of parsed `data` used by
 * `Select`, `Autocomplete`, `MultiSelect` and `TagsInput`, with the
 * options inside `ScrollAreaAutosize` (from `ScrollArea.ts`).
 *
 * `ComboboxStore` is Mantine's `useCombobox`: a headless component on the
 * kit's combobox that keeps the selected option index and the highlight,
 * walks them with the target's keys as Mantine's store does (the kit walks
 * one stand-in item), and turns the kit's requests into Mantine's
 * (`onOptionSubmit`, the new selection, the search, the clear button),
 * several per user act when Mantine does several things (a pick on blur
 * with `autoSelectOnBlur` submits, then closes). The inputs' handlers that
 * Mantine writes around the store (open on focus or press, close on blur,
 * the highlight on open, on close and as the search changes, the clear
 * button's order, Escape's focus return) are its options. The
 * dropdown's `transitionProps` (`fade`, `0` ms by default) run through the
 * headless `Transition` (Popover.ts' `withTransition`), and the kit holds
 * the popup through the exit.
 *
 * Declared divergences:
 * - State ownership (1): `opened`, `search` and the checked `value` are the
 *   caller's (no uncontrolled store); `useCombobox`'s methods are props
 *   (`selectFirstOptionOnChange`, `selectFirstOptionOnDropdownOpen`,
 *   `opened`) and its callbacks messages. The highlighted option is
 *   interaction state: the kit and `ComboboxStore` keep it.
 * - Composition (2): React context becomes the `combobox` value handed to
 *   each part; the options the keyboard walks are listed up front in
 *   `items` (the kit needs them); `targetType` is a root option (the kit
 *   needs to know whether the input is in the dropdown). `view`'s nodes are
 *   wrapped in a `display: contents` `<div>` (a headless closure returns one
 *   node).
 * - Top layer (3): the dropdown is the kit's popup inside the kit's
 *   positioner (`popover="manual"`, UA styles reset), so no portal and no
 *   Floating UI `top`/`left`; the dropdown gets `position: relative` and
 *   `width: var(--anchor-width)` inline; `middlewares` map to the kit's
 *   collision avoidance. The kit owns mounting: the closed dropdown stays in
 *   the page, hidden by Transition's `display: none` (Mantine's
 *   `keepMounted` default) or by the kit's closed positioner.
 * - Kit-owned attributes (5): the kit writes `role="combobox"` (Mantine
 *   only with `withExpandedAttribute`), `aria-*`, `spellcheck`/
 *   `autocorrect`/`autocapitalize` and its `data-popup-open`/`data-pressed`/
 *   `data-combobox-*` on the target; the list's id and `role="listbox"`;
 *   the options' ids, `aria-selected`, `data-highlighted`; a
 *   `role="status"` live region on the empty message; `type`/`tabindex`/
 *   `data-visible` on the clear button.
 */
import { type Component, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Combobox as KitCombobox, ComboboxProps } from "@effect/ui-kit"
import { Effect, Schema, Stream } from "effect"
import { ComboboxClasses, PopoverClasses } from "../core/classes.ts"
import { getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type GetStyles,
  type Mod,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getRadius, getShadow, getSize, type MantineRadius, type MantineShadow, rem } from "../core/units.ts"
import { CheckIcon } from "./Checkbox.ts"
import { ScrollAreaAutosize, type ScrollAreaAutosizeOptions } from "./ScrollArea.ts"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"
import { type InputSize, present, renderInputFrame, type InputFrameProps } from "./Input.ts"
import {
  type ArrowPosition,
  type DropdownConfig,
  type FloatingAxesOffsets,
  type FloatingMiddlewares,
  type FloatingPosition,
  floatingDropdown,
  popoverReset,
  type PopoverWidth,
  toPlacement,
  toPositioning,
  type TransitionOverride,
  type TransitionState,
  withTransition
} from "./Popover.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export interface ComboboxItem {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean | undefined
}

export interface ComboboxItemGroup<T = ComboboxItem | string> {
  readonly group: string
  readonly items: ReadonlyArray<T>
}

type LooseItem = string | (Omit<ComboboxItem, "label"> & { readonly label?: string | undefined })

/** Mantine's `data`: strings, `{ value, label?, disabled? }` or groups of them. */
export type ComboboxData = ReadonlyArray<LooseItem | ComboboxItemGroup<LooseItem>>

export type ComboboxParsedItem = ComboboxItem | ComboboxItemGroup<ComboboxItem>

/** Mantine's `isOptionsGroup`. */
export const isOptionsGroup = (item: ComboboxParsedItem): item is ComboboxItemGroup<ComboboxItem> => "group" in item

const parseItem = (item: any): any => {
  if (typeof item === "string") return { value: item, label: item }
  if (typeof item === "object" && "value" in item && !("label" in item)) {
    return { value: item.value, label: `${item.value}`, disabled: item.disabled }
  }
  if (typeof item === "object" && "group" in item) return { group: item.group, items: item.items.map(parseItem) }
  if (typeof item === "number" || typeof item === "boolean") return { value: `${item}`, label: `${item}` }
  return item
}

/** Mantine's `getParsedComboboxData`. */
export const getParsedComboboxData = (data: ComboboxData | undefined): ReadonlyArray<ComboboxParsedItem> =>
  (data ?? []).map(parseItem)

/** Mantine's `getOptionsLockup`: every option by value. */
export const getOptionsLockup = (options: ReadonlyArray<ComboboxParsedItem>): Record<string, ComboboxItem> =>
  options.reduce<Record<string, ComboboxItem>>((acc, item) => {
    if (isOptionsGroup(item)) return { ...acc, ...getOptionsLockup(item.items) }
    acc[`${item.value}`] = item
    return acc
  }, {})

/** Mantine's `getOptionByLabel`. */
export const getOptionByLabel = (lockup: Record<string, ComboboxItem>, label: string): ComboboxItem | undefined =>
  Object.values(lockup).find((option) => option.label === label)

/** Every option, groups flattened, with its group: what the kit's `items` takes. */
export const flattenComboboxData = (
  data: ReadonlyArray<ComboboxParsedItem>
): ReadonlyArray<ComboboxItem & { readonly group?: string | undefined }> =>
  data.flatMap((item) => isOptionsGroup(item) ? item.items.map((option) => ({ ...option, group: item.group })) : [item])

/** What a custom `filter` gets, as Mantine's `OptionsFilter`. */
export interface OptionsFilterInput {
  readonly options: ReadonlyArray<ComboboxParsedItem>
  readonly search: string
  readonly limit: number
}

export type OptionsFilter = (input: OptionsFilterInput) => ReadonlyArray<ComboboxParsedItem>

/** Mantine's `defaultOptionsFilter`: the label contains the trimmed search, up to `limit`. */
export const defaultOptionsFilter: OptionsFilter = ({ options, search, limit }) => {
  const parsedSearch = search.trim().toLowerCase()
  const result: Array<ComboboxParsedItem> = []
  for (const item of options) {
    if (result.length === limit) return result
    if (isOptionsGroup(item)) {
      const items = defaultOptionsFilter({ options: item.items, search, limit: limit - result.length })
      if (items.length > 0) result.push({ group: item.group, items: items as ReadonlyArray<ComboboxItem> })
    } else if (item.label.toLowerCase().includes(parsedSearch)) result.push(item)
  }
  return result
}

/** Mantine's `isEmptyComboboxData`. */
export const isEmptyComboboxData = (data: ReadonlyArray<ComboboxParsedItem>): boolean => {
  if (data.length === 0) return true
  for (const item of data) {
    if (!isOptionsGroup(item)) return false
    if (item.items.length > 0) return false
  }
  return true
}

/** Mantine's `validateOptions`: every option has a value, and values are unique. */
export const validateOptions = (options: ReadonlyArray<ComboboxParsedItem>, values: Set<string> = new Set()): void => {
  for (const option of options) {
    if (isOptionsGroup(option)) validateOptions(option.items, values)
    else {
      if (option.value === undefined) throw new Error("[@mantine/core] Each option must have value property")
      if (values.has(option.value)) {
        throw new Error(
          `[@mantine/core] Duplicate options are not supported. Option with value "${option.value}" was provided more than once`
        )
      }
      values.add(option.value)
    }
  }
}

/** Mantine's `getComboboxLabelId`: the label's id when the input has a label. */
export const getComboboxLabelId = (options: {
  readonly id: string
  readonly label?: unknown
  readonly labelProps?: { readonly id?: string | undefined } | undefined
  readonly inputWrapperOrder?: ReadonlyArray<string> | undefined
}): string | undefined => {
  if (!present(options.label)) return undefined
  if (options.inputWrapperOrder && !options.inputWrapperOrder.includes("label")) return undefined
  return options.labelProps?.id ?? `${options.id}-label`
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

export type ComboboxSelector =
  | "dropdown"
  | "search"
  | "options"
  | "option"
  | "empty"
  | "header"
  | "footer"
  | "group"
  | "groupLabel"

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

// ---------------------------------------------------------------------------
// Stand-alone parts: chevron, clear button, hidden input
// ---------------------------------------------------------------------------

export interface ComboboxChevronOptions extends ThemeProps, BoxProps, StylesApiProps<"chevron"> {
  readonly size?: InputSize | undefined
  readonly color?: string | undefined
  /** Written as `data-error` (Mantine's `mod: { error }`). */
  readonly error?: unknown
}

export const comboboxChevronVars = (theme: MantineTheme, { size, color }: ComboboxChevronOptions) => ({
  chevron: {
    "--combobox-chevron-size": getSize(size, "combobox-chevron-size"),
    "--combobox-chevron-color": color ? getThemeColor(color, theme) : undefined
  }
})

const errorMod = (error: unknown): string | number | true | undefined =>
  error === undefined || error === null || error === false || error === ""
    ? undefined
    : typeof error === "string" || typeof error === "number"
    ? error
    : true

/** Mantine's `ComboboxChevron`: the up/down chevron in a select's right section. */
export const ComboboxChevron = <Msg>(h: Html.H<Msg>, options: ComboboxChevronOptions = {}) => {
  const props = useProps("ComboboxChevron", null, options)
  const getStyles = createStyles<"chevron", typeof props>({
    name: "ComboboxChevron",
    classes: { chevron: ComboboxClasses.chevron },
    props,
    rootSelector: "chevron",
    varsResolver: comboboxChevronVars
  })
  return applyBox(h.svg, getStyles("chevron"), {
    size: props.size,
    mod: ["combobox-chevron", { error: errorMod(props.error) }, props.mod],
    box: props,
    theme: props.theme
  })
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

/** `clearButtonProps`: what reaches the clear button (Mantine's `Input.ClearButton`). */
export type ComboboxClearButtonProps<Msg> = Omit<CloseButtonOptions<Msg>, "onPress" | "theme">

/**
 * Mantine's `ComboboxClearButton` (an `Input.ClearButton`: a transparent
 * `CloseButton` with `InputClearButton`'s static classes, `tabindex="-1"`,
 * `aria-hidden`). Its `mousedown` is cancelled so the input keeps focus; a
 * press sends `onClear`.
 */
export const ComboboxClearButton = <Msg>(h: Html.H<Msg>, options: ComboboxClearButtonProps<Msg> & ThemeProps & {
  /** The input's size (Mantine's `InputContext`). */
  readonly inputSize?: InputSize | undefined
  readonly onClear?: NoInfer<Msg> | undefined
}) => {
  const { onClear, inputSize, attrs, style, ...rest } = options
  return CloseButton(h, {
    variant: "transparent",
    size: (rest.size ?? (typeof inputSize === "number" ? undefined : inputSize) ?? "sm") as any,
    staticSelector: "InputClearButton",
    ...rest,
    style: { pointerEvents: "all", background: "var(--input-bg)", ...style } as Html.Style,
    attrs: { tabindex: "-1", "aria-hidden": "true", ...attrs },
    onPress: onClear
  }).on("mousedown", () => undefined, { preventDefault: "always" })
}

const clearSectionOffset: Record<string, number> = { xs: 7, sm: 8, md: 10, lg: 12, xl: 15 }

/**
 * Mantine's `InputClearSection`: what the input's right section shows,
 * given the clear button, the caller's `rightSection` and the component's
 * default (the chevron). `null` for `rightSection` shows nothing.
 */
export const inputClearSection = <Msg>(h: Html.H<Msg>, options: {
  readonly clearable: boolean
  readonly clearSection: View.Input<Msg>
  readonly rightSection: View.Input<Msg> | null | undefined
  readonly defaultRightSection?: View.Input<Msg> | undefined
  readonly size?: InputSize | undefined
  readonly mode?: "both" | "rightSection" | "clear" | undefined
}): View.Input<Msg> | undefined => {
  const { rightSection, defaultRightSection } = options
  const clearSection = options.clearable ? options.clearSection : undefined
  const mode = options.mode ?? "both"
  const right = present(rightSection) ? rightSection : undefined
  if (mode === "rightSection") return rightSection === null ? undefined : right ?? defaultRightSection
  if (mode === "clear") return rightSection === null ? undefined : clearSection ?? defaultRightSection
  if (clearSection !== undefined && (right !== undefined || present(defaultRightSection))) {
    return h.div
      .attr("data-combined-clear-section", "true")
      .style({
        display: "flex",
        gap: "2px",
        alignItems: "center",
        paddingInlineEnd: `${clearSectionOffset[typeof options.size === "string" ? options.size : "sm"] ?? 8}px`
      })
      .children(clearSection, right ?? defaultRightSection)
  }
  return rightSection === null ? undefined : right ?? clearSection ?? defaultRightSection
}

/** Mantine's `ComboboxHiddenInput`: the value, joined by `valuesDivider`, for a form. */
export const ComboboxHiddenInput = <Msg>(h: Html.H<Msg>, options: {
  readonly value: string | ReadonlyArray<string> | null | undefined
  readonly valuesDivider?: string | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly disabled?: boolean | undefined
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}) => {
  const value = options.value
  const text = Array.isArray(value)
    ? (value as ReadonlyArray<string>).join(options.valuesDivider ?? ",")
    : value == null
    ? ""
    : `${value}`
  return h.input.attrs({
    type: "hidden",
    value: text,
    name: options.name,
    form: options.form,
    disabled: options.disabled ? "" : undefined,
    ...options.attrs
  })
}

// ---------------------------------------------------------------------------
// The compound Combobox
// ---------------------------------------------------------------------------

/** Mantine's `transitionProps` of the dropdown, its callbacks as messages (`fade`, `0` ms by default). */
export type ComboboxTransitionProps<Msg = never> = TransitionOverride<Msg>

/** Mantine's Popover props of a Combobox (`comboboxProps` of the inputs built on it). */
export interface ComboboxDropdownProps<Msg = never> {
  /**
   * Mantine Popover's `returnFocus` (`false` by default): closing a
   * `targetType: "button"` dropdown puts focus back on the button.
   */
  readonly returnFocus?: boolean | undefined
  /** `bottom` by default. */
  readonly position?: FloatingPosition | undefined
  /** `8` by default; Floating UI's axes object moves along the edge too. */
  readonly offset?: number | FloatingAxesOffsets | undefined
  /** `target` by default. */
  readonly width?: PopoverWidth | undefined
  readonly radius?: MantineRadius | undefined
  readonly shadow?: MantineShadow | undefined
  readonly dropdownPadding?: number | string | undefined
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  /** `true` by default: the dropdown hides while the target is scrolled or clipped out of view. */
  readonly hideDetached?: boolean | undefined
  /** Floating UI's `flip`, `shift`, `size` as the kit's collision avoidance. */
  readonly middlewares?: FloatingMiddlewares | undefined
  readonly withArrow?: boolean | undefined
  /** `7` by default. */
  readonly arrowSize?: number | undefined
  /** `5` by default. */
  readonly arrowOffset?: number | undefined
  readonly arrowRadius?: number | undefined
  /** `side` by default. */
  readonly arrowPosition?: ArrowPosition | undefined
  readonly transitionProps?: ComboboxTransitionProps<Msg> | undefined
  /** `true` by default: the closed dropdown is hidden with `display: none`. */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  /** `viewport`: the options scroll within the viewport's height (`data-floating-height`). */
  readonly floatingHeight?: "viewport" | number | undefined
  /** The pointer over an option moves the highlight to it. */
  readonly resetSelectionOnOptionHover?: boolean | undefined
  /** No dropdown is shown and requests to open are dropped, as Mantine's Popover `disabled`. */
  readonly disabled?: boolean | undefined
  readonly onEnterTransitionEnd?: NoInfer<Msg> | undefined
  readonly onExitTransitionEnd?: NoInfer<Msg> | undefined
  /** Mantine's inline `z-index` of the dropdown, `getDefaultZIndex("popover")` by default. */
  readonly zIndex?: number | string | undefined
  /**
   * `true` by default: the dropdown opens in the browser's top layer, which needs no portal.
   * `false` draws it in place, as Mantine's does without a portal. In the top layer an open
   * dropdown hides the rest of the page from screen readers; drawn in place it doesn't.
   */
  readonly withinPortal?: boolean | undefined
}

/** The kit `Combobox` parts the ports use. */
export interface KitComboboxParts {
  readonly open: boolean
  readonly mounted: boolean
  readonly side: string
  readonly align: string
  readonly highlighted: string | null
  readonly listEmpty: boolean
  readonly selectedItems: ReadonlyArray<{ readonly value: string; readonly label: string }>
  readonly inputGroup: <B>(element: B) => B
  readonly input: <B>(element: B) => B
  readonly trigger: <B>(element: B) => B
  readonly chips: <B>(element: B) => B
  readonly chip: <B>(options: { readonly element: B; readonly value: string }) => B
  readonly chipRemove: <B>(options: { readonly element: B; readonly value: string }) => B
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
  readonly list: <B>(element: B) => B
  readonly item: <B>(options: { readonly element: B; readonly value: string }) => B
  readonly group: <B>(options: { readonly element: B; readonly group: string }) => B
  readonly groupLabel: <B>(options: { readonly element: B; readonly group: string }) => B
  readonly empty: <B>(element: B) => B
  readonly clear: <B>(options: { readonly element: B; readonly keepMounted?: boolean | undefined }) => B | undefined
  /** The store's: the target's keys (and blur), Mantine's `useComboboxTargetProps`. */
  readonly target: <B>(element: B) => B
  /** The store's: an option's press (and hover), by value. */
  readonly option: <B>(element: B, value: string, disabled: boolean) => B
  /**
   * The store's: the open list's keys on another field (arrows, Enter on the
   * highlight, Escape), as PhoneInput's `handleInputKeyDown` drives the store.
   */
  readonly listKeys: <B>(element: B) => B
  /** The store's id of the option with this value. */
  readonly optionId: (value: string) => string
  /** The highlighted option's id while open, for the target's `aria-activedescendant`. */
  readonly activeDescendant: string | undefined
}

/** What every part of a Combobox reads: Mantine's `ComboboxContext`. */
export interface ComboboxContext<Msg> {
  readonly h: Html.H<Msg>
  readonly kit: KitComboboxParts
  readonly theme: MantineTheme
  readonly getStyles: GetStyles<ComboboxSelector>
  readonly staticSelector: string
  readonly size: string | number
  readonly unstyled: boolean
  readonly opened: boolean
  readonly readOnly: boolean
  readonly targetType: "input" | "button"
  readonly floatingHeight: "viewport" | number | undefined
  readonly dropdown: DropdownConfig
  /** Sent by a press on the target of the open dropdown (Select's toggle). */
  readonly closeOnTargetPress?: Msg | undefined
  /** The dropdown's transition: its styles and whether it's drawn. */
  readonly transition: TransitionState
}

export interface ComboboxOptions<Msg>
  extends StylesApiProps<ComboboxSelector>, ThemeProps, ComboboxDropdownProps<Msg>
{
  /** Distinguishes two comboboxes rendered by one parent. */
  readonly key?: string | undefined
  /** Whether the dropdown is open (the store's `dropdownOpened`). The caller owns it. */
  readonly opened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  /** Sent when the dropdown asks to close (Escape, a press outside, focus leaving): Mantine's `onClose`. */
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  /** An option was picked, by press or Enter. */
  readonly onOptionSubmit?: ((value: string) => Msg | undefined) | undefined
  /** The options the keyboard walks, in the order they're drawn. Every `ComboboxOption` value must be here. */
  readonly items: ReadonlyArray<ComboboxItem & { readonly group?: string | undefined }>
  /** The checked value(s): the option the dropdown opens on. */
  readonly value?: string | ReadonlyArray<string> | null | undefined
  /** The kit keeps chips and toggles values (`MultiSelect`). */
  readonly multiple?: boolean | undefined
  /** The target's (or `ComboboxSearch`'s) text. The caller owns it. */
  readonly search?: string | undefined
  /** The user edited the text. */
  readonly onSearchChange?: ((search: string) => Msg | undefined) | undefined
  /** `false`: the target's arrows, Enter and Space do nothing (Mantine's `withKeyboardNavigation`). */
  readonly withKeyboardNavigation?: boolean | undefined
  /** Mantine's `targetType` of the keys: `button` makes Enter open and Space toggle (a non-searchable Select). */
  readonly targetKeys?: "input" | "button" | undefined
  /** Opening points Enter at the checked option without highlighting it (Select's `onDropdownOpen`). */
  readonly activeOnOpen?: boolean | undefined
  /** Closing drops the highlight (the inputs' `onDropdownClose`). */
  readonly resetOnClose?: boolean | undefined
  /** The reset on close comes after what the close changed (Mantine's `setTimeout`, Select and Autocomplete). */
  readonly deferReset?: boolean | undefined
  /** Focus on the target asks to open (the inputs' `openOnFocus`). */
  readonly openOnFocus?: boolean | undefined
  /** A new search drops the highlight (the inputs' `handleSearchChange`). */
  readonly resetOnSearch?: boolean | undefined
  /** A pick drops the highlight. */
  readonly resetOnSubmit?: boolean | undefined
  /**
   * The target's blur asks to close (the inputs' `onBlur`); `"caller"`: the
   * caller asks itself, after its own blur requests (TagsInput's
   * `acceptValueOnBlur`), and the kit's focus-out is dropped.
   */
  readonly closeOnBlur?: boolean | "caller" | undefined
  /** The search a new value asks for (Select's selected label, Mantine's effect on its value). */
  readonly valueSearch?: string | undefined
  /** The search the target's blur asks for (Select's selected label, MultiSelect's `""`). */
  readonly blurSearch?: string | undefined
  /** Space on the target toggles the dropdown (a non-searchable MultiSelect). */
  readonly spaceToggles?: boolean | undefined
  /** `false`: typing doesn't ask to open (TagsInput opens on focus only). */
  readonly openOnChange?: boolean | undefined
  /**
   * The clear button focuses the target, after its requests, and asks to
   * open (TagsInput); with `clearFirst`, only focuses (TreeSelect's
   * `focusTarget()`).
   */
  readonly clearFocuses?: boolean | undefined
  /**
   * Mantine's `combobox.focusSearchInput()` in `onDropdownOpen`: opening a
   * `targetType: "button"` dropdown focuses its `ComboboxSearch`. Otherwise
   * focus stays on the button, where the kit would focus its popup.
   */
  readonly focusSearchOnOpen?: boolean | undefined
  /** Options whose pick only sends `onOptionSubmit`: no value, close or reset (TreeSelect's parents that expand on press). */
  readonly submitOnly?: ReadonlyArray<string> | undefined
  /**
   * A key that moves the highlight from an option to another while open, as
   * a `combobox.selectOption(index)` in Mantine's keydown (TreeSelect's
   * ArrowLeft from a child to its parent).
   */
  readonly moveOnKey?: { readonly key: string; readonly to: Readonly<Record<string, string>> } | undefined
  /** A pick that unchecks an option of a `multiple` combobox sends it (MultiSelect's `onRemove`). */
  readonly onOptionRemove?: ((value: string) => Msg | undefined) | undefined
  /** A pick asks for the empty search before the new value (MultiSelect's `clearSearchOnChange`, TagsInput). */
  readonly clearSearchOnSubmit?: boolean | undefined
  /** A pick asks for the empty search after the new value and the close (a searchable ComboboxPopover). */
  readonly clearSearchAfterSubmit?: boolean | undefined
  /** The clear button sends `onClear` before asking for the empty value (MultiSelect's order). */
  readonly clearFirst?: boolean | undefined
  /** `input` by default; `button` makes the target the kit's trigger and `ComboboxSearch` the input. */
  readonly targetType?: "input" | "button" | undefined
  /** `sm` by default. */
  readonly size?: string | undefined
  readonly readOnly?: boolean | undefined
  /**
   * Typing highlights the first option, as `combobox.selectFirstOption()` on
   * change; `"open"` only while the dropdown is open (PhoneInput's effect).
   */
  readonly selectFirstOptionOnChange?: boolean | "open" | undefined
  /** Opening highlights the first option. */
  readonly selectFirstOptionOnDropdownOpen?: boolean | undefined
  /** A press on the input asks to open. `false` by default (Mantine leaves it to the target's `onClick`). */
  readonly openOnInputClick?: boolean | undefined
  /** A press on the target of an open dropdown asks to close it (Select's toggle). */
  readonly toggleOnInputClick?: boolean | undefined
  /** Ask to close after a pick, as Select does. `false` by default (Mantine leaves it to `onOptionSubmit`). */
  readonly closeOnOptionSubmit?: boolean | undefined
  /** When focus leaves, the highlighted option is submitted (`onOptionSubmit`) before the dropdown closes. */
  readonly autoSelectOnBlur?: boolean | undefined
  /** The clear button was pressed (`clear` part). */
  readonly onClear?: NoInfer<Msg> | undefined
  /** The whole new selection the kit asks for: after a pick, a chip removed, Backspace, the clear button. */
  readonly onValueChange?:
    | ((value: string | ReadonlyArray<string> | null, reason: string) => Msg | undefined)
    | undefined
  /** Arrow keys go around the ends of the list. `true` by default (Mantine's `loop`). */
  readonly loop?: boolean | undefined
  /** The kit's input id. */
  readonly id?: string | undefined
  /** Mantine's `__staticSelector`: the component whose static classes the parts get. */
  readonly staticSelector?: string | undefined
  /** Target, dropdown and anything else, given the combobox. */
  readonly view: (combobox: ComboboxContext<Msg>) => View.Input<Msg>
}

const comboboxDefaults: Partial<ComboboxOptions<unknown>> = {
  keepMounted: true,
  width: "target",
  size: "sm",
  position: "bottom",
  offset: 8,
  arrowSize: 7,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  targetType: "input",
  loop: true
}

// ---------------------------------------------------------------------------
// ComboboxStore: Mantine's `useCombobox` on the kit
// ---------------------------------------------------------------------------

/**
 * The value of the one item the kit walks. Mantine's store walks the drawn
 * options itself (skipping disabled ones, wrapping at the ends, opening on
 * the checked option), so the store keeps the highlight and the kit is given
 * this stand-in, always highlighted while open: the kit's own arrows, Enter
 * and Space then land on it, and the store drops what it asks for.
 */
const STAND_IN = "\u0000mantine-combobox"

const ComboboxStoreOption = Schema.Struct({ value: Schema.String, disabled: Schema.optional(Schema.Boolean) })

export const ComboboxStoreProps = Schema.Struct({
  ...ComboboxProps.fields,
  /** The drawn options, in order: what Mantine's store walks (the kit gets the stand-in). */
  options: Schema.Array(ComboboxStoreOption),
  /** Ask to close after a pick, as Select does. Mantine leaves it to `onOptionSubmit`. */
  closeOnOptionSubmit: Schema.optional(Schema.Boolean),
  /** When focus leaves, the highlighted option is submitted before the dropdown closes. */
  autoSelectOnBlur: Schema.optional(Schema.Boolean),
  /** `false`: the target has no keyboard navigation (Mantine's `withKeyboardNavigation`). */
  keyboard: Schema.optional(Schema.Boolean),
  /** Mantine's `targetType: "button"` keys: Enter opens, Space toggles. */
  buttonKeys: Schema.optional(Schema.Boolean),
  /** Opening highlights the first option (`selectFirstOption()` in `onDropdownOpen`). */
  firstOnOpen: Schema.optional(Schema.Boolean),
  /** Opening points the store at the checked option without showing it (Select's `updateSelectedOptionIndex("active")`). */
  activeOnOpen: Schema.optional(Schema.Boolean),
  /** A new search highlights the first option (`selectFirstOptionOnChange`); `"open"` only while open. */
  firstOnChange: Schema.optional(Schema.Union([Schema.Boolean, Schema.Literals(["open"])])),
  /** Closing drops the highlight (`resetSelectedOption()` in `onDropdownClose`). */
  resetOnClose: Schema.optional(Schema.Boolean),
  /**
   * The reset on close is Mantine's `setTimeout(resetSelectedOption)` (Select,
   * Autocomplete): it comes after what the close changed, so a search the
   * close changed doesn't highlight the first option.
   */
  deferReset: Schema.optional(Schema.Boolean),
  /** Focus on the target asks to open (`openOnFocus`). */
  openOnFocus: Schema.optional(Schema.Boolean),
  /** A new search drops the highlight (the inputs' `handleSearchChange`). */
  resetOnSearch: Schema.optional(Schema.Boolean),
  /** A pick drops the highlight. */
  resetOnSubmit: Schema.optional(Schema.Boolean),
  /** The pointer over an option drops the highlight (`resetSelectionOnOptionHover`). */
  resetOnHover: Schema.optional(Schema.Boolean),
  /** The target's blur asks to close (the inputs' `onBlur`). */
  closeOnBlur: Schema.optional(Schema.Boolean),
  ignoreFocusOut: Schema.optional(Schema.Boolean),
  /** The search a new value asks for (Select's effect on its value). */
  valueSearch: Schema.optional(Schema.String),
  /** The search the target's blur asks for. */
  blurSearch: Schema.optional(Schema.String),
  /** Space on the target toggles the dropdown. */
  spaceToggles: Schema.optional(Schema.Boolean),
  /** `false`: typing doesn't ask to open. */
  openOnChange: Schema.optional(Schema.Boolean),
  /** The clear button focuses the target and asks to open. */
  clearFocuses: Schema.optional(Schema.Boolean),
  keepTargetFocus: Schema.optional(Schema.Boolean),
  /**
   * Escape in the popup focuses the target (a button target): Mantine's
   * dropdown returns focus on Escape to what had it as it opened.
   */
  escapeFocusesTarget: Schema.optional(Schema.Boolean),
  /** A pick asks for the empty search before the new value (MultiSelect's `clearSearchOnChange`). */
  clearSearchOnSubmit: Schema.optional(Schema.Boolean),
  /** A pick asks for the empty search after the new value and the close (ComboboxPopover). */
  clearSearchAfterSubmit: Schema.optional(Schema.Boolean),
  /** The clear button sends `Cleared` before asking for the empty value and search (MultiSelect's order). */
  clearFirst: Schema.optional(Schema.Boolean),
  /** The arrows wrap around the ends. `true` by default. */
  loop: Schema.optional(Schema.Boolean),
  /** Options whose pick only reports `Picked` (TreeSelect's parents that expand on press). */
  submitOnly: Schema.optional(Schema.Array(Schema.String)),
  /** A key that moves the highlight from an option to another (TreeSelect's ArrowLeft to the parent). */
  moveOnKey: Schema.optional(Schema.Struct({ key: Schema.String, to: Schema.Record(Schema.String, Schema.String) }))
})
export type ComboboxStoreProps = typeof ComboboxStoreProps.Type

export const ComboboxStoreModel = Schema.Struct({
  /** Mantine's `selectedOptionIndex`: the option Enter picks, `-1` for none. */
  index: Schema.Number,
  /** The option drawn highlighted (`data-combobox-selected`). */
  highlighted: Schema.NullOr(Schema.String),
  /** The open, search, options and value the store last saw, to tell what changed. */
  seen: Schema.NullOr(Schema.String),
  /** A key asked to open: the open highlights what the key chose. */
  keyOpened: Schema.Boolean,
  /** What the store already asked for since `open` last changed. */
  asked: Schema.NullOr(Schema.Literals(["open", "close"])),
  /** Closed with `deferReset`: until it opens again, a new search highlights nothing. */
  resetPending: Schema.Boolean,
  /** Bumped to focus the target (`FocusComboboxTarget`). */
  focusToken: Schema.Number
})
export type ComboboxStoreModel = typeof ComboboxStoreModel.Type

export const ComboboxStoreMessage = UiSchema.TaggedEnum({
  RequestedOpenCombobox: { reason: Schema.String },
  RequestedCloseCombobox: { reason: Schema.String },
  PickedCombobox: { value: Schema.NullOr(Schema.Union([Schema.String, Schema.Array(Schema.String)])), reason: Schema.String },
  RequestedInputValueCombobox: { inputValue: Schema.String, reason: Schema.String },
  ChangedCombobox: { seen: Schema.String },
  PressedTargetKey: { key: Schema.String },
  BlurredTarget: {},
  FocusedTarget: {},
  ClickedOption: { value: Schema.String },
  HoveredOption: {},
  ClickedClear: {}
})
export type ComboboxStoreMessage = typeof ComboboxStoreMessage.Type

export const ComboboxStoreEvents = UiSchema.TaggedEnum({
  RequestedOpen: { reason: Schema.String },
  RequestedClose: { reason: Schema.String },
  /** An option was picked: Mantine's `onOptionSubmit`. */
  Picked: { value: Schema.String },
  /** The whole new selection the kit asks for: after a pick, a chip removed, the value cleared. */
  RequestedValue: { value: Schema.NullOr(Schema.Union([Schema.String, Schema.Array(Schema.String)])), reason: Schema.String },
  RequestedSearch: { search: Schema.String, reason: Schema.String },
  /** The clear button was pressed (after its `RequestedValue` and `RequestedSearch`). */
  Cleared: {},
  /** A pick unchecked this value of a `multiple` combobox (after its `RequestedValue`). */
  Unpicked: { value: Schema.String }
})
export type ComboboxStoreEvents = typeof ComboboxStoreEvents.Type

const valuesOfProp = (value: string | ReadonlyArray<string> | null | undefined): ReadonlyArray<string> =>
  value == null ? [] : typeof value === "string" ? [value] : value

type StoreOption = typeof ComboboxStoreOption.Type
type StoreModel = ComboboxStoreModel
type StoreStep = Component.Step<StoreModel, ComboboxStoreMessage, ComboboxStoreEvents>

// Mantine's `get-index`.
const nextIndex = (current: number, options: ReadonlyArray<StoreOption>, loop: boolean): number => {
  for (let i = current + 1; i < options.length; i += 1) if (options[i]!.disabled !== true) return i
  if (loop) for (let i = 0; i < options.length; i += 1) if (options[i]!.disabled !== true) return i
  return current
}
const previousIndex = (current: number, options: ReadonlyArray<StoreOption>, loop: boolean): number => {
  for (let i = current - 1; i >= 0; i -= 1) if (options[i]!.disabled !== true) return i
  if (loop) for (let i = options.length - 1; i > -1; i -= 1) if (options[i]!.disabled !== true) return i
  return current
}
const firstIndex = (options: ReadonlyArray<StoreOption>): number => options.findIndex((option) => option.disabled !== true)

/** Mantine's `selectOption`: the index wraps, a disabled option takes the index but not the highlight. */
const selectOption = (model: StoreModel, options: ReadonlyArray<StoreOption>, index: number): StoreModel => {
  const next = index >= options.length ? 0 : index < 0 ? options.length - 1 : index
  const option = options[next]
  return option !== undefined && option.disabled !== true
    ? { ...model, index: next, highlighted: option.value }
    : { ...model, index: next }
}

/** Mantine's `selectActiveOption`: the first checked option, or the first one. */
const selectActiveOption = (model: StoreModel, options: ReadonlyArray<StoreOption>, values: ReadonlyArray<string>): StoreModel => {
  const active = options.findIndex((option) => values.includes(option.value))
  return selectOption(model, options, active === -1 ? 0 : active)
}

const resetOption = (model: StoreModel): StoreModel => ({ ...model, index: -1, highlighted: null })

const seenOf = (props: ComboboxStoreProps): string =>
  JSON.stringify([props.open, props.inputValue, props.options.map((option) => option.value), valuesOfProp(props.value)])

/**
 * Focuses the target each time `token` changes after mount (TagsInput's
 * clear button). `triggerOnly`: a button target's search field in the popup
 * is a target too, and isn't focused.
 */
export const FocusComboboxTarget = Mount.makeStream(
  "FocusComboboxTarget",
  { args: { token: Schema.Number, triggerOnly: Schema.Boolean } },
  (node: HTMLElement, args, changes) =>
    Stream.runForEach(changes, ({ token }) =>
      Effect.sync(() => {
        if (token !== args.token && !(args.triggerOnly && node.tagName === "INPUT")) node.focus()
      })).pipe(Stream.fromEffect, Stream.drain)
)

/** Scrolls an option into view as it becomes highlighted, as Mantine's `selectOption`. */
export const RevealComboboxOption = Mount.makeStream(
  "RevealComboboxOption",
  { args: { highlighted: Schema.Boolean } },
  (node: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, ({ highlighted }) =>
      Effect.sync(() => {
        if (highlighted && typeof node.scrollIntoView === "function") node.scrollIntoView({ block: "nearest" })
      })).pipe(Stream.fromEffect, Stream.drain)
)

const LIST_KEYS = new Set(["ArrowDown", "ArrowUp", "Enter", "Escape"])

/** The keys the target handles (Mantine's `useComboboxTargetProps`), given the store's state. */
const handledKey = (props: ComboboxStoreProps, model: StoreModel, key: string): boolean => {
  if (props.keyboard === false || props.readOnly === true || props.disabled === true) return false
  switch (key) {
    case "ArrowDown":
    case "ArrowUp":
      return true
    case "Enter":
      return (props.open && model.index !== -1) || props.buttonKeys === true
    case " ":
      return props.buttonKeys === true || props.spaceToggles === true
    case "Escape":
      // The kit closes from its input or popup; a trigger keeping focus needs it here.
      return props.open
    default:
      return props.open && props.moveOnKey?.key === key && model.index !== -1 &&
        props.options[model.index] !== undefined && props.moveOnKey.to[props.options[model.index]!.value] !== undefined
  }
}

/**
 * Mantine's `useCombobox` store as a headless component on the kit's
 * `Combobox`: it keeps the selected option index and the highlighted
 * option, walks them with the target's arrows as Mantine's store does,
 * submits the option Enter or a press picks (`onOptionSubmit`, then the new
 * selection, then the close with `closeOnOptionSubmit`), runs the inputs'
 * `onDropdownOpen`/`onDropdownClose`/search highlight policies, and relays
 * the kit's own requests that Mantine has too (a press on the input,
 * typing, a press outside, Escape, the clear button, a chip removed). Its
 * parts are the kit's, with `highlighted` the store's, and `target` and
 * `option` for the target's keys and the options' presses.
 */
export const ComboboxStore = Html.component({
  name: "ComboboxStore",
  props: ComboboxStoreProps,
  model: ComboboxStoreModel,
  message: ComboboxStoreMessage,
  events: ComboboxStoreEvents,
  restore: false
}).make({
  init: () => ({ index: -1, highlighted: null, seen: null, keyOpened: false, asked: null, resetPending: false, focusToken: 0 }),
  update: ($, message) => {
    const props = $.props
    const options = props.options
    const loop = props.loop !== false
    const values = valuesOfProp(props.value)
    const askOpen = (step: StoreStep, reason: string): StoreStep =>
      props.open || step.model.asked === "open"
        ? step
        : step.evolve({ asked: "open" }).emit(ComboboxStoreEvents.RequestedOpen({ reason }))
    const askClose = (step: StoreStep, reason: string): StoreStep =>
      !props.open || step.model.asked === "close"
        ? step
        : step.evolve({ asked: "close" }).emit(ComboboxStoreEvents.RequestedClose({ reason }))
    const scrolled = (step: StoreStep, model: StoreModel): StoreStep => step.evolve(model)
    const submit = (step: StoreStep, value: string): StoreStep => {
      const option = options.find((o) => o.value === value)
      if (option === undefined || option.disabled === true || props.readOnly === true || props.disabled === true) return step
      const selection = props.multiple === true
        ? (values.includes(value) ? values.filter((v) => v !== value) : [...values, value])
        : value
      let next = step.emit(ComboboxStoreEvents.Picked({ value }))
      if (props.submitOnly?.includes(value) === true) return next
      if (props.clearSearchOnSubmit === true && props.inputValue !== "") {
        next = next.emit(ComboboxStoreEvents.RequestedSearch({ search: "", reason: "item-press" }))
      }
      next = next.emit(ComboboxStoreEvents.RequestedValue({ value: selection, reason: "item-press" }))
      if (props.multiple === true && values.includes(value)) next = next.emit(ComboboxStoreEvents.Unpicked({ value }))
      if (props.resetOnSubmit === true) next = next.evolve(resetOption(next.model))
      if (props.closeOnOptionSubmit === true) next = askClose(next, "item-press")
      return props.clearSearchAfterSubmit === true && props.inputValue !== ""
        ? next.emit(ComboboxStoreEvents.RequestedSearch({ search: "", reason: "item-press" }))
        : next
    }
    return ComboboxStoreMessage.match(message, {
      // The kit's requests: its arrows, Enter, Space and item presses land on
      // the stand-in or are the store's; Escape on a closed combobox clears
      // nothing in Mantine; its text changes besides typing are its own.
      RequestedOpenCombobox: ({ reason }) =>
        reason === "list-navigation" || (reason === "input-change" && props.openOnChange === false) ? $.model : askOpen($, reason),
      RequestedCloseCombobox: ({ reason }) =>
        // Clearing the text never closes a Mantine combobox (the kit's, with `openOnInputClick: false`).
        reason === "item-press" || (reason === "focus-out" && props.ignoreFocusOut === true) || reason === "none" ||
          reason === "input-clear"
          ? $.model
          : reason === "escape-key" && props.open && props.escapeFocusesTarget === true
          ? askClose($.evolve({ focusToken: $.model.focusToken + 1 }), reason)
          : askClose($, reason),
      PickedCombobox: ({ value, reason }) => {
        if (reason === "item-press" || reason === "escape-key" || reason === "input-clear") return $.model
        const requested = $.emit(ComboboxStoreEvents.RequestedValue({ value, reason }))
        return reason === "clear-press" ? requested.emit(ComboboxStoreEvents.Cleared()) : requested
      },
      RequestedInputValueCombobox: ({ inputValue, reason }) => {
        if (reason === "clear-press") {
          // The kit asks for the value next only when there is one.
          const requested = $.emit(ComboboxStoreEvents.RequestedSearch({ search: inputValue, reason }))
          return values.some((v) => v !== "") ? requested : requested.emit(ComboboxStoreEvents.Cleared())
        }
        return reason === "input-change" ? $.emit(ComboboxStoreEvents.RequestedSearch({ search: inputValue, reason })) : $.model
      },
      ChangedCombobox: ({ seen }) => {
        const before = $.model.seen === null ? null : JSON.parse($.model.seen) as [boolean, string, Array<string>, Array<string>]
        let model: StoreModel = { ...$.model, seen }
        const [open, search, drawn, picked] = JSON.parse(seen) as [boolean, string, Array<string>, Array<string>]
        let step: StoreStep = $
        // A highlighted option that is no longer drawn loses it.
        if (model.highlighted !== null && !drawn.includes(model.highlighted)) model = { ...model, highlighted: null }
        if (before === null || before[1] !== search) {
          if (props.resetOnSearch === true && before !== null) model = resetOption(model)
          if ((props.firstOnChange === true && !(model.resetPending && !open)) || (props.firstOnChange === "open" && open)) {
            model = selectOption(model, options, firstIndex(options))
          }
        }
        // Select's effect on its value runs on mount too, after the one on the search.
        if (before === null && props.valueSearch !== undefined && props.resetOnSearch === true) model = resetOption(model)
        if (before !== null && before[0] !== open) {
          model = { ...model, asked: null }
          if (open) {
            model = { ...model, resetPending: false }
            if (props.keepTargetFocus === true) model = { ...model, focusToken: model.focusToken + 1 }
            if (!model.keyOpened) {
              if (props.firstOnOpen === true) model = selectOption(model, options, firstIndex(options))
              else if (props.activeOnOpen === true) model = { ...model, index: options.findIndex((o) => values.includes(o.value)) }
            }
          } else if (props.resetOnClose === true) model = { ...resetOption(model), resetPending: props.deferReset === true }
          model = { ...model, keyOpened: false }
        }
        if (before !== null && JSON.stringify(before[3]) !== JSON.stringify(picked) && props.valueSearch !== undefined) {
          // Select's search follows its value (Mantine's effect on `value`).
          if (props.valueSearch !== search) {
            step = step.emit(ComboboxStoreEvents.RequestedSearch({ search: props.valueSearch, reason: "none" }))
          }
          if (props.resetOnSearch === true) model = resetOption(model)
        }
        return step.evolve(model)
      },
      PressedTargetKey: ({ key }) => {
        if (!handledKey(props, $.model, key)) return $.model
        switch (key) {
          case "ArrowDown":
          case "ArrowUp": {
            if (!props.open) {
              const opened = askOpen($, "keyboard")
              return scrolled(opened, { ...selectActiveOption(opened.model, options, values), keyOpened: true })
            }
            const index = key === "ArrowDown"
              ? nextIndex($.model.index, options, loop)
              : previousIndex($.model.index, options, loop)
            return scrolled($, selectOption($.model, options, index))
          }
          case "Enter": {
            if (props.open && $.model.index !== -1) {
              const option = options[$.model.index]
              return option === undefined ? $.model : submit($, option.value)
            }
            return askOpen($, "keyboard")
          }
          case " ":
            return props.open ? askClose($, "keyboard") : askOpen($, "keyboard")
          case "Escape":
            return askClose($, "escape-key")
          default: {
            const to = props.moveOnKey?.to[options[$.model.index]?.value ?? ""]
            const index = to === undefined ? -1 : options.findIndex((option) => option.value === to)
            return index === -1 ? $.model : scrolled($, selectOption($.model, options, index))
          }
        }
      },
      FocusedTarget: () => props.openOnFocus === true && props.readOnly !== true && props.disabled !== true ? askOpen($, "focus") : $.model,
      BlurredTarget: () => {
        let step: StoreStep = $
        if (props.autoSelectOnBlur === true && $.model.index !== -1) {
          const option = options[$.model.index]
          if (option !== undefined) step = submit(step, option.value)
        }
        if (props.closeOnBlur === true) step = askClose(step, "focus-out")
        if (props.blurSearch !== undefined && props.blurSearch !== props.inputValue) {
          step = step.emit(ComboboxStoreEvents.RequestedSearch({ search: props.blurSearch, reason: "focus-out" }))
        }
        return step
      },
      ClickedOption: ({ value }) => submit($, value),
      ClickedClear: () => {
        if (props.readOnly === true || props.disabled === true) return $.model
        const value = (step: StoreStep) =>
          step.emit(ComboboxStoreEvents.RequestedValue({ value: props.multiple === true ? [] : null, reason: "clear-press" }))
        const search = (step: StoreStep) =>
          props.inputValue === "" ? step : step.emit(ComboboxStoreEvents.RequestedSearch({ search: "", reason: "clear-press" }))
        if (props.clearFirst === true) {
          const cleared = search(value($.emit(ComboboxStoreEvents.Cleared())))
          return props.clearFocuses === true ? cleared.evolve({ focusToken: $.model.focusToken + 1 }) : cleared
        }
        const requested = search(value($))
        return props.clearFocuses === true
          ? askOpen(requested.evolve({ focusToken: $.model.focusToken + 1 }), "clear-press").emit(ComboboxStoreEvents.Cleared())
          : requested.emit(ComboboxStoreEvents.Cleared())
      },
      HoveredOption: () => props.resetOnHover === true ? $.evolve(resetOption($.model)) : $.model
    })
  },
  subscriptions: ({ props }) => [
    Subscription.make("changed", seenOf(props), (seen: string) => Stream.make(ComboboxStoreMessage.ChangedCombobox({ seen })))
  ],
  parts: (p, model) => {
    const {
      options: _o,
      closeOnOptionSubmit: _c,
      autoSelectOnBlur: _a,
      keyboard: _k,
      buttonKeys: _b,
      firstOnOpen: _fo,
      activeOnOpen: _ao,
      firstOnChange: _fc,
      resetOnClose: _rc,
      deferReset: _dr,
      openOnFocus: _of,
      resetOnSearch: _rs,
      resetOnSubmit: _rsu,
      resetOnHover: _rh,
      closeOnBlur: _cb,
      ignoreFocusOut: _ifo,
      valueSearch: _vs,
      blurSearch: _bs,
      spaceToggles: _st,
      openOnChange: _oc,
      clearFocuses: _cf2,
      keepTargetFocus: _ktf,
      escapeFocusesTarget: _eft,
      clearSearchOnSubmit: _cs,
      clearSearchAfterSubmit: _csa,
      clearFirst: _cf,
      loop: _l,
      submitOnly: _so,
      moveOnKey: _mk,
      ...kitProps
    } = p.props
    const props = p.props
    const standIn = { value: STAND_IN, label: "" }
    const target = p.part(["input", "button"], (b) =>
      b.on("keydown", ({ composing, key }: Html.KeyPayload) =>
        !composing && handledKey(props, model, key) ? ComboboxStoreMessage.PressedTargetKey({ key }) : undefined, {
        preventDefault: true
      })
        .onMount(FocusComboboxTarget({ token: model.focusToken, triggerOnly: props.inputInPopup === true }))
        .on("focus", () => props.openOnFocus === true && !props.open ? ComboboxStoreMessage.FocusedTarget() : undefined)
        .on("blur", () =>
          props.closeOnBlur === true || props.autoSelectOnBlur === true || props.blurSearch !== undefined
            ? ComboboxStoreMessage.BlurredTarget()
            : undefined)
    )
    const option = p.part("div", (b, value: string, disabled: boolean) => {
      const reffed = b.onMount(RevealComboboxOption({ highlighted: model.highlighted === value }))
      const hovered = props.resetOnHover === true ? reffed.on("pointerenter", ComboboxStoreMessage.HoveredOption()) : reffed
      return disabled ? hovered : hovered.on("click", ComboboxStoreMessage.ClickedOption({ value }))
    })
    const listKeys = p.part("input", (b) =>
      b.on("keydown", ({ composing, key }: Html.KeyPayload) =>
        !composing && props.open && LIST_KEYS.has(key) && handledKey(props, model, key)
          ? ComboboxStoreMessage.PressedTargetKey({ key })
          : undefined, { preventDefault: true }))
    // The clear button is the store's: Mantine's keeps focus where it is.
    const clear = p.part("button", (b) => b.on("click", ComboboxStoreMessage.ClickedClear()))
    return p.child(KitCombobox, {
      props: {
        ...kitProps,
        // The kit walks the stand-in only (see `STAND_IN`); every option is
        // still one of its items, for its ARIA.
        items: [standIn, ...kitProps.items],
        filteredItems: [standIn],
        limit: 1,
        autoHighlight: "always" as any,
        highlightItemOnHover: false
      },
      onEmit: {
        RequestedOpen: ({ reason }) => ComboboxStoreMessage.RequestedOpenCombobox({ reason }),
        RequestedClose: ({ reason }) => ComboboxStoreMessage.RequestedCloseCombobox({ reason }),
        Picked: ({ value, reason }) => ComboboxStoreMessage.PickedCombobox({ value, reason }),
        RequestedInputValue: ({ inputValue, reason }) =>
          ComboboxStoreMessage.RequestedInputValueCombobox({ inputValue, reason }),
        Highlighted: () => undefined,
        Settled: () => undefined
      },
      parts: (kit) => ({
        ...kit,
        highlighted: model.highlighted,
        clear: <B>({ element }: { readonly element: B }) => clear(element as never) as B,
        optionId: (value: string) => p.id("option", value),
        activeDescendant: props.open && model.highlighted !== null ? p.id("option", model.highlighted) : undefined,
        target,
        option,
        listKeys
      })
    })
  }
})

/**
 * Mantine's `Combobox`: the store (the kit's combobox) around the caller's
 * target and dropdown, with the dropdown's `Transition`.
 */
export const Combobox = <Msg>(h: Html.H<Msg>, options: ComboboxOptions<Msg>) => {
  const props = useProps("Combobox", comboboxDefaults as Partial<ComboboxOptions<Msg>>, options)
  const { theme } = props
  const staticSelector = props.staticSelector ?? "Combobox"
  const size = props.size ?? "sm"
  const unstyled = props.unstyled === true
  const getStyles = createStyles<ComboboxSelector, typeof props>({
    name: staticSelector,
    classes: ComboboxClasses,
    props: { ...props, size },
    varsResolver: comboboxVars
  })
  const getPopoverStyles = createStyles<"dropdown" | "arrow", ThemeProps & BoxProps & StylesApiProps<"dropdown" | "arrow">>({
    name: "Popover",
    classes: PopoverClasses,
    props: { theme, unstyled },
    rootSelector: "dropdown",
    varsResolver: () => ({
      dropdown: {
        "--popover-radius": props.radius === undefined ? undefined : getRadius(props.radius),
        "--popover-shadow": getShadow(props.shadow)
      }
    })
  })
  const arrowSize = props.arrowSize ?? 7
  const disabled = props.disabled === true
  const open = props.opened && !disabled
  const { side, align } = toPlacement(props.position, "bottom")
  const button = props.targetType === "button"
  const transitionProps = props.transitionProps ?? {}
  const multiple = props.multiple === true
  const values = valuesOfProp(props.value)
  const items = props.items.map((item) => ({
    value: item.value,
    label: item.label,
    ...(item.disabled === true ? { disabled: true } : {}),
    ...(item.group === undefined ? {} : { group: item.group })
  }))
  const duration = transitionProps.duration ?? 0

  return withTransition(h, {
    ...transitionProps,
    key: props.key ?? "",
    mounted: open,
    duration,
    exitDuration: transitionProps.exitDuration ?? duration,
    transition: transitionProps.transition ?? "fade",
    respectReducedMotion: theme.respectReducedMotion === true,
    keepMounted: transitionProps.keepMounted ?? props.keepMounted !== false,
    keepMountedMode: transitionProps.keepMountedMode ?? props.keepMountedMode ?? "display-none",
    onEntered: transitionProps.onEntered ?? props.onEnterTransitionEnd,
    onExited: transitionProps.onExited ?? props.onExitTransitionEnd,
    view: (transition) => {
      const dropdown: DropdownConfig = {
        theme,
        getStyles: getPopoverStyles as GetStyles<any>,
        width: props.width,
        floatingStrategy: props.floatingStrategy,
        hideDetached: props.hideDetached !== false,
        withArrow: props.withArrow,
        arrowSize,
        arrowOffset: props.arrowOffset ?? 5,
        arrowRadius: props.arrowRadius ?? 0,
        arrowPosition: props.arrowPosition ?? "side",
        zIndex: props.zIndex ?? getDefaultZIndex("popover"),
        size: props.middlewares?.size === true,
        transition
      }
      return ComboboxStore(h, {
        ...(props.key === undefined ? {} : { key: props.key }),
        props: {
          open,
          inputValue: props.search ?? "",
          items,
          options: items.map((item) => item.disabled === true ? { value: item.value, disabled: true } : { value: item.value }),
          value: multiple ? values : values[0] ?? null,
          multiple,
          firstOnOpen: props.selectFirstOptionOnDropdownOpen === true,
          firstOnChange: props.selectFirstOptionOnChange === "open" ? "open" : props.selectFirstOptionOnChange === true,
          resetOnHover: props.resetSelectionOnOptionHover === true,
          loop: props.loop !== false,
          ...(props.submitOnly === undefined ? {} : { submitOnly: props.submitOnly }),
          ...(props.moveOnKey === undefined ? {} : { moveOnKey: props.moveOnKey }),
          keyboard: props.withKeyboardNavigation !== false,
          buttonKeys: props.targetKeys === "button",
          activeOnOpen: props.activeOnOpen === true,
          resetOnClose: props.resetOnClose === true,
          deferReset: props.deferReset === true,
          openOnFocus: props.openOnFocus === true,
          resetOnSearch: props.resetOnSearch === true,
          resetOnSubmit: props.resetOnSubmit === true,
          closeOnBlur: props.closeOnBlur === true,
          ignoreFocusOut: props.closeOnBlur === true || props.closeOnBlur === "caller",
          ...(props.valueSearch === undefined ? {} : { valueSearch: props.valueSearch }),
          ...(props.blurSearch === undefined ? {} : { blurSearch: props.blurSearch }),
          spaceToggles: props.spaceToggles === true,
          openOnChange: props.openOnChange !== false,
          clearFocuses: props.clearFocuses === true,
          keepTargetFocus: button && props.focusSearchOnOpen !== true,
          escapeFocusesTarget: button,
          finalFocus: props.returnFocus === true,
          clearSearchOnSubmit: props.clearSearchOnSubmit === true,
          clearSearchAfterSubmit: props.clearSearchAfterSubmit === true,
          clearFirst: props.clearFirst === true,
          openOnInputClick: props.openOnInputClick === true,
          inputInPopup: button,
          disabled,
          readOnly: props.readOnly === true,
          modal: false,
          holdExit: transition.hold,
          ...(props.id === undefined ? {} : { id: props.id }),
          side,
          align,
          ...toPositioning({ offset: props.offset ?? 8, withArrow: props.withArrow, arrowSize, middlewares: props.middlewares, shiftPadding: 5 }),
          positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute",
          ...(props.withinPortal === false ? { topLayer: false } : {}),
          closeOnOptionSubmit: props.closeOnOptionSubmit === true,
          autoSelectOnBlur: props.autoSelectOnBlur === true
        },
        onEmit: {
          RequestedOpen: () => (props.opened || disabled ? undefined : props.onDropdownOpen),
          RequestedClose: () => (props.opened ? props.onDropdownClose : undefined),
          Picked: ({ value }) => props.onOptionSubmit?.(value),
          RequestedValue: ({ value, reason }) => props.onValueChange?.(value, reason),
          RequestedSearch: ({ search }) => props.onSearchChange?.(search),
          Cleared: () => props.onClear,
          Unpicked: ({ value }) => props.onOptionRemove?.(value)
        },
        view: (parts) => {
          const kit = parts as unknown as KitComboboxParts
          const ctx: ComboboxContext<Msg> = {
            h,
            kit,
            theme,
            getStyles,
            staticSelector,
            size,
            unstyled,
            opened: props.opened,
            readOnly: props.readOnly === true,
            targetType: button ? "button" : "input",
            floatingHeight: props.floatingHeight,
            dropdown,
            transition,
            closeOnTargetPress: props.toggleOnInputClick === true && open ? props.onDropdownClose : undefined
          }
          return h.div.style({ display: "contents" }).children(props.view(ctx))
        }
      })
    }
  })
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

export interface ComboboxTargetOptions {
  /** `true` by default: `aria-haspopup`, `data-expanded`, `autocomplete`… */
  readonly withAriaAttributes?: boolean | undefined
  /** `false` by default in Mantine; the kit's input always has `aria-expanded`. */
  readonly withExpandedAttribute?: boolean | undefined
  /** `off` by default. */
  readonly autoComplete?: string | undefined
}

const targetAttrs = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxTargetOptions) =>
  options.withAriaAttributes === false
    ? {}
    : {
      "aria-activedescendant": combobox.kit.activeDescendant,
      "aria-haspopup": "listbox",
      autocomplete: options.autoComplete ?? "off",
      "data-expanded": combobox.opened ? "true" : undefined,
      "data-mantine-stop-propagation": combobox.opened ? "true" : undefined
    }

/**
 * With `toggleOnInputClick`, a primary press closes an open dropdown. On the
 * caller's layer: the kit's own press handler (which only opens) still runs.
 * Only the innermost element with a handler gets an event, so the field and
 * the box around it (a `ComboboxDropdownTarget`) each need it.
 */
const closingOnPress = <Msg, B>(combobox: ComboboxContext<Msg>, element: B): B => {
  const close = combobox.closeOnTargetPress
  return close === undefined
    ? element
    : (element as any).on("mousedown", ({ button }: { readonly button: number }) => (button === 0 ? close : undefined))
}

/**
 * Mantine's `ComboboxTarget`: the kit's combobox on the target's field (an
 * `<input>`), or its trigger on a `<button>` with `targetType: "button"`.
 * The dropdown is placed against it. Mantine's attributes come after the
 * kit's, so add classes after it (`InputBase` does).
 */
export const ComboboxTarget = <Msg, B extends { attrs(attributes: any): any }>(
  combobox: ComboboxContext<Msg>,
  element: B,
  options: ComboboxTargetOptions = {}
): B => {
  const pressed = combobox.targetType === "button" ? element : closingOnPress(combobox, element)
  const applied = combobox.kit.target(combobox.targetType === "button" ? combobox.kit.trigger(pressed) : combobox.kit.input(pressed))
  return (applied as any).attrs(targetAttrs(combobox, options)) as B
}

/**
 * Mantine's `ComboboxEventsTarget`: the field that gets the keyboard (the
 * kit's input) when the dropdown is placed against another element (a
 * `ComboboxDropdownTarget`, such as a `PillsInput`).
 */
export const ComboboxEventsTarget = <Msg, B extends { attrs(attributes: any): any }>(
  combobox: ComboboxContext<Msg>,
  element: B,
  options: ComboboxTargetOptions = {}
): B => (combobox.kit.target(combobox.kit.input(closingOnPress(combobox, element))) as any).attrs(targetAttrs(combobox, options)) as B

/**
 * Mantine's `ComboboxDropdownTarget`: the element the dropdown is placed
 * against (the kit's input group). With `toggleOnInputClick`, a press on it
 * closes an open dropdown, as the `PillsInput` box's
 * `toggleDropdown` in Mantine's MultiSelect.
 */
export const ComboboxDropdownTarget = <Msg, B>(combobox: ComboboxContext<Msg>, element: B): B =>
  combobox.kit.inputGroup(closingOnPress(combobox, element))

export interface ComboboxPartOptions extends BoxProps {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly classNames?: Partial<Record<ComboboxSelector, string>> | undefined
  readonly styles?: Partial<Record<ComboboxSelector, Html.Style>> | undefined
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

const partStyles = <Msg>(
  combobox: ComboboxContext<Msg>,
  selector: ComboboxSelector,
  options: ComboboxPartOptions
) => {
  const own = combobox.getStyles(selector, { className: cx(options.classNames?.[selector], options.className), style: { ...options.styles?.[selector], ...options.style } as Html.Style })
  return own
}

export interface ComboboxDropdownOptions extends ComboboxPartOptions {
  /** Hides the dropdown (`data-hidden`), as for a read-only select or no options. */
  readonly hidden?: boolean | undefined
  readonly mod?: Mod | undefined
}

/**
 * Mantine's `ComboboxDropdown`: the kit's popup with Popover's and
 * Combobox's dropdown classes, the transition's styles and the arrow.
 * `.children(...)` lands in it.
 */
export const ComboboxDropdown = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxDropdownOptions = {}) => {
  const { h, kit, dropdown } = combobox
  const own = partStyles(combobox, "dropdown", options)
  const config: DropdownConfig = {
    ...dropdown,
    getStyles: ((selector: "dropdown" | "arrow", opts: any = {}) => {
      const popover = dropdown.getStyles(selector, opts)
      if (selector !== "dropdown") return popover
      return {
        ...popover,
        className: cx(popover.className, own.className),
        style: { ...popover.style, ...own.style }
      }
    }) as GetStyles<any>
  }
  const { className: _c, style: _s, classNames: _cn, styles: _st, hidden, mod, attrs, ...box } = options
  type Dropdown = typeof h.div
  return floatingDropdown(h, config, {
    side: kit.side,
    align: kit.align,
    popup: kit.popup,
    arrow: kit.arrow,
    wrap: (popup) =>
      kit.positioner(
        h.div.attr("style", popoverReset).attr("data-mantine-hide-detached", config.hideDetached === false ? undefined : "true")
      ).children(popup as any)
  }, {
    ...box,
    attrs,
    mod: [{
      "data-hidden": hidden === true,
      "data-floating-height": combobox.floatingHeight === undefined ? undefined : String(combobox.floatingHeight)
    }, mod]
  }) as unknown as Dropdown
}

export interface ComboboxOptionsOptions extends ComboboxPartOptions {
  /** The id of the element that names the list (the input's label). */
  readonly labelledBy?: string | undefined
  readonly "aria-label"?: string | undefined
}

/** Mantine's `ComboboxOptions`: the kit's list. `.children(...)` lands in it. */
export const ComboboxOptions = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxOptionsOptions = {}) => {
  const { h, kit } = combobox
  const { labelledBy, "aria-label": ariaLabel, attrs, className: _c, style: _s, classNames: _cn, styles: _st, ...box } = options
  const element = applyBox(h.div, partStyles(combobox, "options", options), {
    box,
    theme: combobox.theme,
    attrs: { "aria-labelledby": labelledBy, "aria-label": ariaLabel, ...attrs }
  })
  return kit.list(element).on("mousedown", () => undefined, { preventDefault: "always" })
}

export interface ComboboxOptionOptions extends ComboboxPartOptions {
  readonly value: string
  /** The option is checked (`data-combobox-active`). */
  readonly active?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly mod?: Mod | undefined
}

/**
 * Mantine's `ComboboxOption`: one of the kit's items, highlighted
 * (`data-combobox-selected`) by the kit. `.children(...)` lands in it.
 */
export const ComboboxOption = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxOptionOptions) => {
  const { h, kit } = combobox
  const { value, active, disabled, mod, attrs, className: _c, style: _s, classNames: _cn, styles: _st, ...box } = options
  const element = applyBox(h.div, partStyles(combobox, "option", options), {
    mod: [
      "combobox-option",
      { "combobox-active": active, "combobox-disabled": disabled, "combobox-selected": kit.highlighted === value },
      mod
    ],
    box,
    theme: combobox.theme,
    attrs: { "aria-disabled": disabled ? "true" : undefined, value, ...attrs }
  })
  return (kit.option(kit.item({ element, value }), value, disabled === true) as typeof element).attr("id", kit.optionId(value))
}

export interface ComboboxGroupOptions<Msg> extends ComboboxPartOptions {
  readonly label?: View.Input<Msg> | undefined
  /** The `group` of the items inside, when `label` isn't that string. */
  readonly group?: string | undefined
}

/** Mantine's `ComboboxGroup`: a group with its label. `.children(...)` lands after the label. */
export const ComboboxGroup = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxGroupOptions<Msg> = {}) => {
  const { h, kit } = combobox
  const { label, group, attrs, className: _c, style: _s, classNames, styles, ...box } = options
  const key = group ?? (typeof label === "string" ? label : undefined)
  const hasLabel = present(label)
  const root = applyBox(h.div, partStyles(combobox, "group", options), {
    box,
    theme: combobox.theme,
    attrs: { role: "group", ...attrs }
  })
  const labelElement = applyBox(h.div, combobox.getStyles("groupLabel", {
    className: classNames?.groupLabel,
    style: styles?.groupLabel
  }), { theme: combobox.theme })
  const kitRoot = key === undefined ? root : kit.group({ element: root, group: key })
  return kitRoot.children(
    hasLabel && (key === undefined ? labelElement : kit.groupLabel({ element: labelElement, group: key })).children(label)
  )
}

/** Mantine's `ComboboxEmpty`: the empty message. `.children(...)` lands in it. */
export const ComboboxEmpty = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxPartOptions = {}) => {
  const { attrs, className: _c, style: _s, classNames: _cn, styles: _st, ...box } = options
  return applyBox(combobox.h.div, partStyles(combobox, "empty", options), {
    box,
    theme: combobox.theme,
    attrs
  })
}

const plainPart = <Msg>(combobox: ComboboxContext<Msg>, selector: "header" | "footer", options: ComboboxPartOptions) => {
  const { attrs, className: _c, style: _s, classNames: _cn, styles: _st, ...box } = options
  return applyBox(combobox.h.div, partStyles(combobox, selector, options), { box, theme: combobox.theme, attrs })
    .on("mousedown", () => undefined, { preventDefault: "always" })
}

/** Mantine's `ComboboxHeader`. `.children(...)` lands in it. */
export const ComboboxHeader = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxPartOptions = {}) =>
  plainPart(combobox, "header", options)

/** Mantine's `ComboboxFooter`. `.children(...)` lands in it. */
export const ComboboxFooter = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxPartOptions = {}) =>
  plainPart(combobox, "footer", options)

export interface ComboboxSearchOptions<Msg> extends Omit<InputFrameProps<Msg>, "pointer" | "multiline">, BoxProps {
  readonly placeholder?: string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly classNames?: Partial<Record<"wrapper" | "input" | "section", string>> | undefined
  readonly styles?: Partial<Record<"wrapper" | "input" | "section", Html.Style>> | undefined
  readonly unstyled?: boolean | undefined
  readonly withAriaAttributes?: boolean | undefined
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

/**
 * Mantine's `ComboboxSearch`: an `Input` inside the dropdown that gets the
 * keyboard. With `targetType: "button"` it is the kit's input; its text is
 * the Combobox's `search`.
 */
export const ComboboxSearch = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxSearchOptions<Msg> = {}) => {
  const { h, kit } = combobox
  const search = combobox.getStyles("search")
  const { placeholder, attrs, withAriaAttributes, ...rest } = options
  // Mantine renders an `Input`, with its default props.
  const frame = useProps("Input", {
    variant: "default",
    leftSectionPointerEvents: "none",
    rightSectionPointerEvents: "none",
    withAria: true,
    withErrorStyles: true
  } as Partial<typeof rest>, { ...rest, theme: combobox.theme } as typeof rest & ThemeProps)
  const field = (kit.target(kit.input(h.input)) as any).attrs(targetAttrs(combobox, { withAriaAttributes }))
  return renderInputFrame(h, field, {
    ...frame,
    theme: combobox.theme,
    size: options.size ?? combobox.size,
    classNames: { ...options.classNames, input: cx(search.className, options.classNames?.input) },
    styles: { ...options.styles, input: { ...search.style, ...options.styles?.input } as Html.Style }
  } as any, {
    staticSelector: "Combobox",
    box: true,
    fieldAttrs: { placeholder, ...attrs }
  })
}

/** Mantine's `scrollAreaProps` of the options dropdown: `ScrollArea.Autosize`'s options. */
export type ComboboxScrollAreaProps<Msg = never> = Omit<ScrollAreaAutosizeOptions<Msg>, "children" | "theme">

// ---------------------------------------------------------------------------
// OptionsDropdown
// ---------------------------------------------------------------------------

export type RenderOption<Msg> = (input: { readonly option: ComboboxItem; readonly checked: boolean }) => View.Input<Msg>

export interface OptionsDropdownOptions<Msg> {
  readonly data: ReadonlyArray<ComboboxParsedItem>
  readonly hidden?: boolean | undefined
  readonly hiddenWhenEmpty?: boolean | undefined
  readonly filter?: OptionsFilter | undefined
  /** The text to filter by; no filtering when left out. */
  readonly search?: string | undefined
  readonly limit?: number | undefined
  readonly maxDropdownHeight?: number | string | undefined
  readonly withScrollArea?: boolean | undefined
  /** `true` by default; `false` keeps every option while `search` is set. */
  readonly filterOptions?: boolean | undefined
  readonly withCheckIcon?: boolean | undefined
  readonly withAlignedLabels?: boolean | undefined
  readonly value?: string | ReadonlyArray<string> | null | undefined
  readonly checkIconPosition?: "left" | "right" | undefined
  readonly nothingFoundMessage?: View.Input<Msg> | undefined
  readonly unstyled?: boolean | undefined
  readonly labelId?: string | undefined
  readonly "aria-label"?: string | undefined
  readonly renderOption?: RenderOption<Msg> | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
}

/** The options an `OptionsDropdown` draws, filtered as Mantine does. */
export const filterOptionsData = (options: {
  readonly data: ReadonlyArray<ComboboxParsedItem>
  readonly filter?: OptionsFilter | undefined
  readonly search?: string | undefined
  readonly limit?: number | undefined
  readonly filterOptions?: boolean | undefined
}): ReadonlyArray<ComboboxParsedItem> =>
  typeof options.search === "string"
    ? (options.filter ?? defaultOptionsFilter)({
      options: options.data,
      search: options.filterOptions === false ? "" : options.search,
      limit: options.limit ?? Infinity
    })
    : options.data

/** Mantine's `OptionsDropdown`: the dropdown of parsed `data`, filtered, with groups and the empty message. */
export const OptionsDropdown = <Msg>(combobox: ComboboxContext<Msg>, options: OptionsDropdownOptions<Msg>) => {
  const { h } = combobox
  validateOptions(options.data)
  const filtered = filterOptionsData(options)
  const isEmpty = isEmptyComboboxData(filtered)
  const values = options.value == null ? [] : typeof options.value === "string" ? [options.value] : options.value
  const checkIconPosition = options.checkIconPosition ?? "left"
  const option = (item: ComboboxItem) => {
    const checked = values.includes(item.value)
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
      mod: { "data-reverse": checkIconPosition === "right", "data-checked": checked }
    }).children(
      ...(options.renderOption
        ? [options.renderOption({ option: item, checked })]
        : [checkIconPosition === "left" && check, h.span.children(item.label), checkIconPosition === "right" && check])
    )
  }
  const items = filtered.map((item) =>
    isOptionsGroup(item) ? ComboboxGroup(combobox, { label: item.group }).children(item.items.map(option)) : option(item)
  )
  const floatingHeight = combobox.floatingHeight
  const content: View.Input<Msg> = options.withScrollArea === false
    ? items
    : ScrollAreaAutosize(h, {
      mah: floatingHeight === "viewport" ? "var(--combobox-floating-options-max-height)" : options.maxDropdownHeight ?? 220,
      type: "scroll",
      scrollbarSize: "var(--combobox-padding)",
      offsetScrollbars: "y",
      theme: combobox.theme,
      ...options.scrollAreaProps,
      children: items
    })
  return ComboboxDropdown(combobox, {
    hidden: options.hidden === true || (options.hiddenWhenEmpty === true && isEmpty),
    mod: { "data-composed": true }
  }).children(
    ComboboxOptions(combobox, { labelledBy: options.labelId, "aria-label": options["aria-label"] }).children(
      content,
      isEmpty && present(options.nothingFoundMessage) && ComboboxEmpty(combobox).children(options.nothingFoundMessage)
    )
  )
}

/** The kit items an `OptionsDropdown` draws, for `Combobox`'s `items`. */
export const optionsDropdownItems = (filtered: ReadonlyArray<ComboboxParsedItem>) => flattenComboboxData(filtered)
