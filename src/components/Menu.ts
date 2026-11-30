/**
 * Menu — Mantine `Menu` (with `MenuTarget`, `MenuDropdown`, `MenuItem`,
 * `MenuLabel`, `MenuDivider`) on Effect UI, built on the `@effect/ui-kit`
 * headless `Menu`.
 *
 * Upstream: `@mantine/core/components/Menu`. Same dropdown DOM
 * (`dropdown > [focus placeholder] items…`, `item > [section] label
 * [section]`), classes (the dropdown has Popover's and Menu's), data
 * attributes and CSS variables (`--popover-*`, `--menu-item-color`,
 * `--menu-item-hover`). The kit owns the keyboard (arrows, Home/End,
 * typeahead, Enter/Space), focus, dismissal and placement; the caller owns
 * `opened`:
 *
 *   Menu(h, {
 *     opened: model.menu,
 *     onChange: (opened) => opened ? Msg.RequestedOpenMenu() : Msg.RequestedCloseMenu(),
 *     items: [{ value: "settings", label: "Settings" }, { value: "delete", label: "Delete" }],
 *     onItemClick: (value) => Msg.PickedMenuItem({ value }),
 *     children: (menu) => [
 *       MenuTarget(menu, h.button.children("Open")),
 *       MenuDropdown(menu).children(
 *         MenuLabel(menu).children("Application"),
 *         MenuItem(menu, { value: "settings", leftSection: icon }).children("Settings"),
 *         MenuDivider(menu),
 *         MenuItem(menu, { value: "delete", color: "red" }).children("Delete")
 *       )
 *     ]
 *   })
 *
 * A pick (click, Enter, Space, a release after a press-drag) sends
 * `onItemClick(value)`, or the item's own `onClick` message, and the kit
 * asks to close unless `closeOnItemClick`/`closeMenuOnClick` is `false`.
 *
 * Declared divergences:
 * - `items` lists every item's `value` and `label` up front (the kit drives
 *   navigation and typeahead from it; Mantine reads its children), and each
 *   `MenuItem` names its `value`.
 * - An item is a `<div role="menuitem">`, not a `<button>`: the kit's item
 *   part only takes a `<div>`. It keeps Mantine's classes
 *   (`UnstyledButton` included); a disabled item has `aria-disabled` and
 *   `data-disabled` instead of `disabled` (Mantine's CSS reads either). The
 *   kit's `data-menu-item` holds the value (Mantine's is `true`), and the
 *   kit owns `tabindex`, `data-highlighted` and the ids.
 * - The dropdown is the kit's popup inside its positioner, a
 *   `popover="manual"` element in the top layer (UA styles reset inline);
 *   no portal, no Floating UI (`top`/`left`/`z-index` aren't written), the
 *   dropdown gets `position: relative`. It stays in the page while closed,
 *   hidden. No `Transition`.
 * - The kit menu isn't modal (`modal: false`): no scroll lock, as Mantine.
 * - `trigger: "hover" | "click-hover"` use the kit's `openOnHover` with
 *   `openDelay`/`closeDelay`. Submenus (`Menu.Sub`) aren't ported.
 * - Per-item `onClick` is collected while the dropdown renders and read by
 *   the pick; `onItemClick` doesn't depend on that.
 * - Target and dropdown are wrapped in a `display: contents` `<div>`.
 * - `MenuItem` returns its label, so the label `<div>` is drawn even for an
 *   item with only sections (Mantine leaves it out without `children`).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Menu as KitMenu } from "@effect/ui-kit"
import { MenuClasses, PopoverClasses, UnstyledButtonClasses } from "../core/classes.ts"
import { parseThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import type { MantineRadius, MantineShadow } from "../core/units.ts"
import {
  type ArrowPosition,
  type DropdownConfig,
  type DropdownOptions,
  type FloatingPosition,
  floatingDropdown,
  popoverReset,
  popoverVars,
  type PopoverWidth,
  toPlacement
} from "./Popover.ts"

export type MenuSelector = "dropdown" | "label" | "divider" | "item" | "itemLabel" | "itemSection" | "chevron" | "arrow"

export interface MenuEntry {
  readonly value: string
  /** The text typeahead matches. */
  readonly label: string
  readonly disabled?: boolean | undefined
}

export interface MenuOptions<Msg> extends StylesApiProps<MenuSelector>, ThemeProps {
  readonly key?: string | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly opened: boolean
  readonly onChange?: ((opened: boolean) => Msg | undefined) | undefined
  readonly onOpen?: NoInfer<Msg> | undefined
  readonly onClose?: NoInfer<Msg> | undefined
  /** Every item, in order. */
  readonly items: ReadonlyArray<MenuEntry>
  /** Maps a picked item's value to the caller's message. */
  readonly onItemClick?: ((value: string) => Msg | undefined) | undefined
  /** `true` by default. */
  readonly closeOnItemClick?: boolean | undefined
  /** `true` by default. */
  readonly closeOnEscape?: boolean | undefined
  /** `true` by default. */
  readonly closeOnClickOutside?: boolean | undefined
  /** `click` by default. */
  readonly trigger?: "click" | "hover" | "click-hover" | undefined
  readonly openDelay?: number | undefined
  /** `100` by default (hover triggers). */
  readonly closeDelay?: number | undefined
  /** Arrow keys wrap around. `true` by default. */
  readonly loop?: boolean | undefined
  /** Gives focus back to the target on close. `true` by default, as Mantine's Menu. */
  readonly returnFocus?: boolean | undefined
  /** Draws Mantine's initial focus placeholder. `true` by default. */
  readonly withInitialFocusPlaceholder?: boolean | undefined
  readonly position?: FloatingPosition | undefined
  readonly offset?: number | undefined
  readonly width?: PopoverWidth | undefined
  readonly withArrow?: boolean | undefined
  readonly arrowSize?: number | undefined
  readonly arrowOffset?: number | undefined
  readonly arrowRadius?: number | undefined
  readonly arrowPosition?: ArrowPosition | undefined
  readonly radius?: MantineRadius | undefined
  readonly shadow?: MantineShadow | undefined
  readonly disabled?: boolean | undefined
  readonly variant?: string | undefined
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  /** Accepted for API parity; the top layer needs no z-index. */
  readonly zIndex?: number | string | undefined
  readonly id?: string | undefined
  readonly children: (menu: MenuContext<Msg>) => View.Input<Msg>
}

interface KitMenuParts {
  readonly side: string
  readonly align: string
  readonly trigger: <B>(options: {
    readonly element: B
    readonly openOnHover?: boolean | undefined
    readonly delay?: number | undefined
    readonly closeDelay?: number | undefined
  }) => B
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
  readonly item: <B>(options: { readonly element: B; readonly value: string; readonly closeOnClick?: boolean | undefined }) => B
}

/** What the compound parts need from their `Menu`. */
export interface MenuContext<Msg> {
  readonly h: Html.H<Msg>
  readonly opened: boolean
  readonly theme: MantineTheme
  readonly unstyled: boolean
  readonly getStyles: (selector: MenuSelector, options?: { readonly className?: string | undefined; readonly style?: Html.Style | undefined }) => import("../core/styles.ts").ResolvedStyles
  readonly kit: KitMenuParts
  readonly dropdown: DropdownConfig
  readonly closeOnItemClick: boolean
  readonly withInitialFocusPlaceholder: boolean
  readonly hover: { readonly delay: number; readonly closeDelay: number } | undefined
  readonly entries: ReadonlyMap<string, MenuEntry>
  /** Per-item `onClick` messages, collected as the dropdown renders. */
  readonly clicks: Map<string, Msg>
}

const defaultProps: Partial<MenuOptions<unknown>> = {
  closeOnItemClick: true,
  closeOnEscape: true,
  closeOnClickOutside: true,
  withInitialFocusPlaceholder: true,
  loop: true,
  trigger: "click",
  openDelay: 0,
  closeDelay: 100,
  returnFocus: true,
  position: "bottom",
  offset: 8,
  arrowSize: 7,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  width: "max-content"
}

export const Menu = <Msg>(h: Html.H<Msg>, options: MenuOptions<Msg>) => {
  const props = useProps("Menu", defaultProps as Partial<MenuOptions<Msg>>, options)
  const getStyles = createStyles<MenuSelector, typeof props & BoxProps>({
    name: "Menu",
    classes: MenuClasses,
    props
  })
  // The dropdown and arrow are Popover's, with the static selector `Menu`.
  const getPopoverStyles = createStyles<"dropdown" | "arrow" | "overlay", typeof props & BoxProps>({
    name: "Menu",
    classes: PopoverClasses,
    props: { ...props, classNames: undefined, styles: undefined, className: undefined },
    varsResolver: popoverVars as any,
    rootSelector: "dropdown"
  })
  const { side, align } = toPlacement(props.position, "bottom")
  const arrowSize = props.arrowSize ?? 7
  const clicks = new Map<string, Msg>()
  const request = (opened: boolean): Msg | undefined =>
    props.onChange !== undefined ? props.onChange(opened) : opened ? props.onOpen : props.onClose
  const hover = props.trigger === "hover" || props.trigger === "click-hover"
    ? { delay: props.openDelay ?? 0, closeDelay: props.closeDelay ?? 100 }
    : undefined
  return KitMenu(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      open: props.opened && props.disabled !== true,
      items: props.items.map((item) => ({ value: item.value, label: item.label, disabled: item.disabled === true })),
      disabled: props.disabled,
      modal: false,
      loopFocus: props.loop,
      finalFocus: props.returnFocus,
      side,
      align,
      sideOffset: (props.offset ?? 8) + (props.withArrow ? arrowSize / 2 : 0),
      positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute",
      ...(props.id === undefined ? {} : { id: `${props.id}-dropdown` })
    },
    onEmit: {
      RequestedOpen: () => (props.opened ? undefined : request(true)),
      RequestedClose: ({ reason }) =>
        !props.opened ||
          (reason === "escape-key" && props.closeOnEscape === false) ||
          (reason === "outside-press" && props.closeOnClickOutside === false)
          ? undefined
          : request(false),
      Picked: ({ value }) => props.onItemClick?.(value) ?? clicks.get(value),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined
    },
    view: (parts) => {
      const kit = parts as unknown as KitMenuParts
      const ctx: MenuContext<Msg> = {
        h,
        opened: props.opened,
        theme: props.theme,
        unstyled: props.unstyled === true,
        getStyles: (selector, opts = {}) => getStyles(selector, { className: opts.className, style: opts.style }),
        kit,
        closeOnItemClick: props.closeOnItemClick !== false,
        withInitialFocusPlaceholder: props.withInitialFocusPlaceholder !== false,
        hover,
        entries: new Map(props.items.map((item) => [item.value, item])),
        clicks,
        dropdown: {
          theme: props.theme,
          getStyles: (selector: "dropdown" | "arrow" | "overlay", opts: any = {}) => {
            const own = getPopoverStyles(selector, opts)
            if (selector !== "dropdown") return own
            // Menu's `classNames.dropdown`/`styles.dropdown`/`className` go with Menu's dropdown class.
            const menu = getStyles("dropdown", { withStaticClass: false })
            return {
              ...own,
              className: cx(own.className, menu.className),
              style: { ...own.style, ...menu.style }
            }
          },
          variant: props.variant,
          width: props.width,
          floatingStrategy: props.floatingStrategy,
          withArrow: props.withArrow,
          arrowSize,
          arrowOffset: props.arrowOffset ?? 5,
          arrowRadius: props.arrowRadius ?? 0,
          arrowPosition: props.arrowPosition ?? "side"
        }
      }
      return h.div.style({ display: "contents" }).children(props.children(ctx))
    }
  })
}

/** Mantine's `MenuTarget`: the kit's trigger on the target's `<button>`, with `data-expanded`. */
export const MenuTarget = <Msg, B extends View.PartTarget<"button">>(
  menu: MenuContext<Msg>,
  element: B
): ReturnType<B["attr"]> =>
  menu.kit.trigger({
    element: (element as any).attr("data-expanded", menu.opened ? "true" : undefined),
    ...(menu.hover === undefined ? {} : { openOnHover: true, ...menu.hover })
  }) as unknown as ReturnType<B["attr"]>

/** Mantine's `MenuDropdown`: `.children(...)` lands in it, after the focus placeholder. */
export const MenuDropdown = <Msg>(menu: MenuContext<Msg>, options: DropdownOptions = {}) => {
  const { h, kit } = menu
  const dropdown = floatingDropdown(h, menu.dropdown, {
    side: kit.side,
    align: kit.align,
    popup: kit.popup,
    arrow: kit.arrow,
    wrap: (popup) => kit.positioner(h.div.attr("style", popoverReset)).children(popup as any)
  }, { ...options, attrs: { "data-menu-dropdown": "true" } })
  return menu.withInitialFocusPlaceholder
    ? dropdown.children(
      h.div.attrs({ tabindex: "-1", "data-autofocus": "true", "data-mantine-stop-propagation": "true" }).style({ outline: "0" })
    )
    : dropdown
}

export interface MenuItemOptions<Msg> extends BoxProps {
  /** The item's value, as listed in `items`. */
  readonly value: string
  readonly color?: string | undefined
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  readonly disabled?: boolean | undefined
  /** Overrides the menu's `closeOnItemClick`. */
  readonly closeMenuOnClick?: boolean | undefined
  /** Sent when this item is picked, unless the menu's `onItemClick` answers. */
  readonly onClick?: NoInfer<Msg> | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

const present = (input: unknown) => input !== undefined && input !== null && input !== false

/** Mantine's `MenuItem`. Returns the label: `.children(...)` lands in `mantine-Menu-itemLabel`. */
export const MenuItem = <Msg>(menu: MenuContext<Msg>, options: MenuItemOptions<Msg>) => {
  const { h, theme } = menu
  if (options.onClick !== undefined) menu.clicks.set(options.value, options.onClick)
  const color = options.color
  const colors = color ? theme.variantColorResolver({ color, theme, variant: "light" }) : undefined
  const parsed = color ? parseThemeColor({ color, theme }) : null
  const item = menu.getStyles("item", {
    className: options.className,
    style: {
      ...options.style,
      "--menu-item-color": parsed?.isThemeColor && parsed.shade === undefined
        ? `var(--mantine-color-${parsed.color}-6)`
        : colors?.color,
      "--menu-item-hover": colors?.hover
    } as Html.Style
  })
  const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme, unstyled: menu.unstyled, className: item.className }
  })("root", { focusable: true })
  const disabled = options.disabled === true || menu.entries.get(options.value)?.disabled === true
  const label = applyBox(h.div, menu.getStyles("itemLabel"), { theme })
  return label.forward((labelNode) =>
    menu.kit.item({
      element: applyBox(h.div, { ...item, className: unstyled.className }, {
        mod: [{ disabled }, options.mod],
        box: options,
        theme,
        attrs: { "data-mantine-stop-propagation": "true" }
      }).children(
        present(options.leftSection) &&
          applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "left" }, theme }).children(options.leftSection),
        labelNode,
        present(options.rightSection) &&
          applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "right" }, theme }).children(options.rightSection)
      ),
      value: options.value,
      closeOnClick: options.closeMenuOnClick ?? menu.closeOnItemClick
    }) as any
  )
}

/** Mantine's `MenuLabel`. */
export const MenuLabel = <Msg>(menu: MenuContext<Msg>, options: BoxProps & { readonly className?: string | undefined; readonly style?: Html.Style | undefined } = {}) =>
  applyBox(menu.h.div, menu.getStyles("label", options), { box: options, theme: menu.theme })

/** Mantine's `MenuDivider`. */
export const MenuDivider = <Msg>(menu: MenuContext<Msg>, options: BoxProps & { readonly className?: string | undefined; readonly style?: Html.Style | undefined } = {}) =>
  applyBox(menu.h.div, menu.getStyles("divider", options), { box: options, theme: menu.theme })
