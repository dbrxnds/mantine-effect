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
 * `opened` (the store's `dropdownOpened`), the kit owns the highlighted
 * option, the keyboard, focus and placement, and `view` gets the combobox
 * to hand to each part:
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
 * kit's combobox that keeps the highlighted option and turns the kit's
 * requests into Mantine's (`onOptionSubmit`, the new selection, the search,
 * the clear button), several per user act when Mantine does several things
 * (a pick on blur with `autoSelectOnBlur` submits, then closes). The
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
import { UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Combobox as KitCombobox, ComboboxProps } from "@effect/ui-kit"
import { Schema } from "effect"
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
  /** Also send the kit's own text changes to `onSearchChange`: the picked label, clearing, the selected label put back on close. */
  readonly syncSearch?: boolean | undefined
  /** `input` by default; `button` makes the target the kit's trigger and `ComboboxSearch` the input. */
  readonly targetType?: "input" | "button" | undefined
  /** `sm` by default. */
  readonly size?: string | undefined
  readonly readOnly?: boolean | undefined
  /** Typing highlights the first option, as `combobox.selectFirstOption()` on change. */
  readonly selectFirstOptionOnChange?: boolean | undefined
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

export const ComboboxStoreProps = Schema.Struct({
  ...ComboboxProps.fields,
  /** Ask to close after a pick, as Select does. Mantine leaves it to `onOptionSubmit`. */
  closeOnOptionSubmit: Schema.optional(Schema.Boolean),
  /** Also ask for the kit's own text changes: the picked label, clearing, the selected label put back on close. */
  syncSearch: Schema.optional(Schema.Boolean),
  /** When focus leaves, the highlighted option is submitted before the dropdown closes. */
  autoSelectOnBlur: Schema.optional(Schema.Boolean)
})
export type ComboboxStoreProps = typeof ComboboxStoreProps.Type

export const ComboboxStoreModel = Schema.Struct({
  /** The highlighted option, Mantine's selected option index. */
  highlighted: Schema.NullOr(Schema.String)
})
export type ComboboxStoreModel = typeof ComboboxStoreModel.Type

export const ComboboxStoreMessage = UiSchema.TaggedEnum({
  RequestedOpenCombobox: { reason: Schema.String },
  RequestedCloseCombobox: { reason: Schema.String },
  PickedCombobox: { value: Schema.NullOr(Schema.Union([Schema.String, Schema.Array(Schema.String)])), reason: Schema.String },
  RequestedInputValueCombobox: { inputValue: Schema.String, reason: Schema.String },
  HighlightedCombobox: { value: Schema.NullOr(Schema.String) }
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
  Cleared: {}
})
export type ComboboxStoreEvents = typeof ComboboxStoreEvents.Type

const valuesOfProp = (value: string | ReadonlyArray<string> | null | undefined): ReadonlyArray<string> =>
  value == null ? [] : typeof value === "string" ? [value] : value

/**
 * Mantine's `useCombobox` store as a headless component on the kit's
 * `Combobox`: it keeps the highlighted option, relays the kit's requests
 * as Mantine's store calls them (`onOptionSubmit` for a pick, the dropdown
 * left open after it unless `closeOnOptionSubmit`, typed text only unless
 * `syncSearch`), and submits the highlighted option when focus leaves with
 * `autoSelectOnBlur`. Its parts are the kit's.
 */
export const ComboboxStore = Html.component({
  name: "ComboboxStore",
  props: ComboboxStoreProps,
  model: ComboboxStoreModel,
  message: ComboboxStoreMessage,
  events: ComboboxStoreEvents,
  restore: false
}).make({
  init: () => ({ highlighted: null }),
  update: ($, message) =>
    ComboboxStoreMessage.match(message, {
      RequestedOpenCombobox: ({ reason }) => $.emit(ComboboxStoreEvents.RequestedOpen({ reason })),
      RequestedCloseCombobox: ({ reason }) => {
        if (reason === "focus-out" && $.props.autoSelectOnBlur === true && $.model.highlighted !== null) {
          const value = $.model.highlighted
          const before = valuesOfProp($.props.value)
          const selection = $.props.multiple === true
            ? (before.includes(value) ? before.filter((v) => v !== value) : [...before, value])
            : value
          return $.emit(ComboboxStoreEvents.Picked({ value }))
            .emit(ComboboxStoreEvents.RequestedValue({ value: selection, reason: "item-press" }))
            .emit(ComboboxStoreEvents.RequestedClose({ reason }))
        }
        return reason === "item-press" && $.props.closeOnOptionSubmit !== true
          ? $.model
          : $.emit(ComboboxStoreEvents.RequestedClose({ reason }))
      },
      PickedCombobox: ({ value, reason }) => {
        const requested = ComboboxStoreEvents.RequestedValue({ value, reason })
        if (reason === "clear-press") return $.emit(requested).emit(ComboboxStoreEvents.Cleared())
        if (reason !== "item-press") return $.emit(requested)
        if (typeof value === "string") return $.emit(ComboboxStoreEvents.Picked({ value })).emit(requested)
        const before = valuesOfProp($.props.value)
        const next = value ?? []
        const toggled = next.find((v) => !before.includes(v)) ?? before.find((v) => !next.includes(v))
        return toggled === undefined ? $.emit(requested) : $.emit(ComboboxStoreEvents.Picked({ value: toggled })).emit(requested)
      },
      RequestedInputValueCombobox: ({ inputValue, reason }) => {
        if (reason === "clear-press") {
          // The kit asks for the value next only when there is one.
          const requested = $.emit(ComboboxStoreEvents.RequestedSearch({ search: inputValue, reason }))
          return valuesOfProp($.props.value).some((v) => v !== "") ? requested : requested.emit(ComboboxStoreEvents.Cleared())
        }
        return $.props.syncSearch === true || reason === "input-change"
          ? $.emit(ComboboxStoreEvents.RequestedSearch({ search: inputValue, reason }))
          : $.model
      },
      HighlightedCombobox: ({ value }) => $.evolve({ highlighted: value })
    }),
  parts: (p) => {
    const { closeOnOptionSubmit: _c, syncSearch: _s, autoSelectOnBlur: _a, ...kitProps } = p.props
    return p.child(KitCombobox, {
      props: kitProps,
      onEmit: {
        RequestedOpen: ({ reason }) => ComboboxStoreMessage.RequestedOpenCombobox({ reason }),
        RequestedClose: ({ reason }) => ComboboxStoreMessage.RequestedCloseCombobox({ reason }),
        Picked: ({ value, reason }) => ComboboxStoreMessage.PickedCombobox({ value, reason }),
        RequestedInputValue: ({ inputValue, reason }) =>
          ComboboxStoreMessage.RequestedInputValueCombobox({ inputValue, reason }),
        Highlighted: ({ value }) => ComboboxStoreMessage.HighlightedCombobox({ value }),
        Settled: () => undefined
      },
      parts: (kit) => kit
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
          filteredItems: items,
          value: multiple ? values : values[0] ?? null,
          multiple,
          autoHighlight: props.selectFirstOptionOnDropdownOpen === true ? "always" as any : props.selectFirstOptionOnChange === true,
          highlightItemOnHover: props.resetSelectionOnOptionHover === true,
          loopFocus: props.loop !== false,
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
          syncSearch: props.syncSearch === true,
          autoSelectOnBlur: props.autoSelectOnBlur === true
        },
        onEmit: {
          RequestedOpen: () => (props.opened || disabled ? undefined : props.onDropdownOpen),
          RequestedClose: () => (props.opened ? props.onDropdownClose : undefined),
          Picked: ({ value }) => props.onOptionSubmit?.(value),
          RequestedValue: ({ value, reason }) => props.onValueChange?.(value, reason),
          RequestedSearch: ({ search }) => props.onSearchChange?.(search),
          Cleared: () => props.onClear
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
      "aria-haspopup": "listbox",
      autocomplete: options.autoComplete ?? "off",
      "data-expanded": combobox.opened ? "true" : undefined,
      "data-mantine-stop-propagation": combobox.opened ? "true" : undefined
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
  const close = combobox.closeOnTargetPress
  // On the caller's layer: the kit's own press handler (which only opens) still runs.
  const pressed = close === undefined || combobox.targetType === "button"
    ? element
    : (element as any).on("mousedown", ({ button }: { readonly button: number }) => (button === 0 ? close : undefined))
  const applied = combobox.targetType === "button" ? combobox.kit.trigger(pressed) : combobox.kit.input(pressed)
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
): B => (combobox.kit.input(element) as any).attrs(targetAttrs(combobox, options)) as B

/** Mantine's `ComboboxDropdownTarget`: the element the dropdown is placed against (the kit's input group). */
export const ComboboxDropdownTarget = <Msg, B>(combobox: ComboboxContext<Msg>, element: B): B =>
  combobox.kit.inputGroup(element)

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
  return kit.item({ element, value })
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

/** Mantine's `ComboboxEmpty`: the kit's empty message. `.children(...)` lands in it. */
export const ComboboxEmpty = <Msg>(combobox: ComboboxContext<Msg>, options: ComboboxPartOptions = {}) => {
  const { attrs, className: _c, style: _s, classNames: _cn, styles: _st, ...box } = options
  return combobox.kit.empty(applyBox(combobox.h.div, partStyles(combobox, "empty", options), {
    box,
    theme: combobox.theme,
    attrs
  }))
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
  const field = (kit.input(h.input) as any).attrs(targetAttrs(combobox, { withAriaAttributes }))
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
