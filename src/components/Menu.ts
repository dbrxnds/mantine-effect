/**
 * Menu — Mantine `Menu` and its parts (`MenuTarget`, `MenuDropdown`,
 * `MenuItem`, `MenuLabel`, `MenuDivider`, `MenuCheckboxItem`,
 * `MenuCheckboxGroup`, `MenuRadioItem`, `MenuRadioGroup`, `MenuSearch`,
 * `MenuSub` with `MenuSubItem`/`MenuSubDropdown`, `MenuContextMenu`) on
 * Effect UI, built on the `@effect/ui-kit` headless `Menu`.
 *
 * Upstream: `@mantine/core/components/Menu`. Same dropdown DOM
 * (`dropdown > [focus placeholder] items…`, `item > [indicator] [section]
 * [label] [section]`), classes (the dropdown has Popover's and Menu's), data
 * attributes, CSS variables (`--popover-*`, `--menu-item-color`,
 * `--menu-item-hover`) and inline styles (transition, `z-index`, width).
 * The kit owns the keyboard (arrows, Home/End, typeahead, Enter/Space,
 * submenus' arrow keys), focus, dismissal and placement; the caller owns
 * `opened`:
 *
 *   Menu(h, {
 *     opened: model.menu,
 *     onChange: (opened) => opened ? Msg.RequestedOpenMenu() : Msg.RequestedCloseMenu(),
 *     items: [{ value: "settings", label: "Settings" }, { value: "wrap", label: "Wrap lines", checked: model.wrap }],
 *     children: (menu) => [
 *       MenuTarget(menu, h.button.children("Open")),
 *       MenuDropdown(menu).children(
 *         MenuLabel(menu).children("Application"),
 *         MenuItem(menu, { value: "settings", onClick: Msg.ClickedSettings() }).children("Settings"),
 *         MenuCheckboxItem(menu, { value: "wrap", onChange: (checked) => Msg.ToggledWrap({ checked }) }).children("Wrap lines")
 *       )
 *     ]
 *   })
 *
 * A pick (click, Enter, Space, a release after a press-drag) sends the
 * item's own message (`onClick`, a checkbox's `onChange(checked)`, a radio
 * group's `onChange(value)`), or else `onItemClick(value)`, and the kit asks
 * to close unless `closeOnItemClick`/`closeMenuOnClick` is `false` (checkbox
 * and radio items stay open unless `closeMenuOnClick`). `onChange` is the
 * request; without it, `onOpen`/`onClose` are. Transitions are Popover's
 * (`fade`, 150ms by default), with enter and exit.
 *
 * A submenu is `MenuSub(menu, { value, opened, onChange, items, children })`
 * inside a dropdown: `value` names the parent's item that opens it (listed
 * in the parent's `items`), `MenuSubItem(sub, …)` draws that item with
 * Mantine's chevron, and `MenuSubDropdown(sub)` its dropdown.
 *
 * Declared divergences:
 * - State ownership (1): the caller owns `opened` (and each submenu's); one
 *   event sends one message, so a request goes to `onChange` when given,
 *   else to `onOpen`/`onClose`. `defaultOpened`/`defaultChecked`/
 *   `defaultValue` aren't ported.
 * - Composition (2): `items` lists every item's `value`, `label`, `disabled`
 *   and `checked` up front (the kit drives navigation, typeahead and the
 *   checked state from it), and each item part names its `value`; groups and
 *   submenus are context objects handed to their parts; target and dropdown
 *   are wrapped in a `display: contents` `<div>`.
 * - Top layer (3): the dropdown is the kit's popup inside its positioner, a
 *   `popover="manual"` element (UA styles reset inline); no portal, no
 *   Floating UI (`top`/`left` aren't written), the dropdown gets
 *   `position: relative`. The kit menu isn't modal, as Mantine's.
 * - Element changes the kit requires (5): an item is a `<div>` (the kit's
 *   item part takes a `<div>`), keeping Mantine's classes (`UnstyledButton`'s
 *   too); a disabled item has `aria-disabled`/`data-disabled` and no
 *   `disabled`; the kit's `data-menu-item` holds the value (Mantine's is
 *   `true`) and it owns `tabindex`, `data-highlighted` and the ids. The
 *   target is a `<button>` (the kit's trigger part). `MenuSearch`'s field is
 *   the kit's `input` part (`role="searchbox"`, it owns the highlight).
 *   `MenuContextMenu`'s element gets the kit's `tabindex="0"` and
 *   `data-menu-context`, so the keyboard reaches it and opens the menu
 *   (ContextMenu key, Shift+F10).
 * - Keyboard and focus are the kit's: a press-opened menu focuses the
 *   dropdown (Mantine: its focus placeholder), a keyboard-opened one
 *   highlights the first item, and ArrowUp from no highlight goes to the
 *   last; the arrows reach disabled items (highlighted, never picked); Tab
 *   closes the menu and moves on (there's no `trapFocus`); an item picked
 *   with the menu left open stays highlighted; a typeahead of several
 *   characters keeps the item it matched; Escape closes the topmost menu
 *   wherever focus is, a submenu's the whole menu as Mantine's. In
 *   `MenuSearch`, Home and End move the caret unless an item is highlighted
 *   and the field is empty. Focus goes back to the target as Mantine's
 *   `useFocusReturn` does (`TrackDropdownFocus`, 10ms after the close, if
 *   focus is lost or unmoved), so a hover-opened menu doesn't take it.
 * - Messages (1): a pick in a submenu asks the root to close before the
 *   item's message, and also reports the submenu's close; the query's
 *   clearing after the close is sent only when there's text to clear.
 *   Mantine's duplicate `onChange` calls (hover menus, submenus) and the
 *   open reported by a `disabled` menu are its bugs, not copied.
 */
import type { View } from "@effect/ui"
import { View as ViewModule } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Menu as KitMenu } from "@effect/ui-kit"
import { MenuClasses, PopoverClasses, UnstyledButtonClasses } from "../core/classes.ts"
import { parseThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import type { MantineRadius, MantineShadow, MantineSize } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { AccordionChevron } from "./Accordion.ts"
import { CheckIcon } from "./Checkbox.ts"
import { renderInputFrame } from "./Input.ts"
import {
  type ArrowPosition,
  type DropdownConfig,
  type DropdownOptions,
  type FloatingAxesOffsets,
  type FloatingMiddlewares,
  type FloatingPosition,
  floatingDropdown,
  popoverReset,
  popoverVars,
  type PopoverWidth,
  toPlacement,
  toPositioning,
  TrackDropdownFocus,
  type TransitionOverride,
  type TransitionState,
  withTouchStyles,
  withTransition
} from "./Popover.ts"
import { RadioIcon } from "./Radio.ts"

export type MenuSelector =
  | "dropdown"
  | "label"
  | "divider"
  | "item"
  | "itemLabel"
  | "itemIndicator"
  | "itemSection"
  | "chevron"
  | "search"
  | "arrow"

export interface MenuEntry {
  readonly value: string
  /** The text typeahead matches. */
  readonly label: string
  readonly disabled?: boolean | undefined
  /** A checkbox or radio item's state. */
  readonly checked?: boolean | undefined
}

export interface MenuOptions<Msg> extends StylesApiProps<MenuSelector>, ThemeProps {
  readonly key?: string | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly opened: boolean
  readonly onChange?: ((opened: boolean) => NoInfer<Msg> | undefined) | undefined
  readonly onOpen?: NoInfer<Msg> | undefined
  readonly onClose?: NoInfer<Msg> | undefined
  /** Every item, in order (a submenu's opener included). */
  readonly items: ReadonlyArray<MenuEntry>
  /** Maps a picked item's value to the caller's message, when the item has none of its own. */
  readonly onItemClick?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** `true` by default. */
  readonly closeOnItemClick?: boolean | undefined
  /** `true` by default. */
  readonly closeOnEscape?: boolean | undefined
  /** `true` by default. */
  readonly closeOnClickOutside?: boolean | undefined
  /** `click` by default. */
  readonly trigger?: "click" | "hover" | "click-hover" | undefined
  /** `0` by default (hover triggers). */
  readonly openDelay?: number | undefined
  /** `100` by default (hover triggers). */
  readonly closeDelay?: number | undefined
  /** Arrow keys wrap around. `true` by default. */
  readonly loop?: boolean | undefined
  /** Gives focus back to the target on close. `true` by default, as Mantine's Menu. */
  readonly returnFocus?: boolean | undefined
  /** Draws Mantine's initial focus placeholder. `true` by default. */
  readonly withInitialFocusPlaceholder?: boolean | undefined
  /** `with-indicators` by default: checkbox and radio items keep their indicator's room. */
  readonly alignItemsLabels?: "with-indicators" | "all" | "none" | undefined
  /** The indicator of checked checkbox and radio items. */
  readonly checkIcon?: View.Input<Msg> | undefined
  readonly position?: FloatingPosition | undefined
  readonly offset?: number | FloatingAxesOffsets | undefined
  readonly middlewares?: FloatingMiddlewares | undefined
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
  /** `true` by default: the dropdown hides while the target is scrolled or clipped out of view. */
  readonly hideDetached?: boolean | undefined
  readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  readonly onEnterTransitionEnd?: NoInfer<Msg> | undefined
  readonly onExitTransitionEnd?: NoInfer<Msg> | undefined
  /** `300` by default, written inline as Mantine does. */
  readonly zIndex?: number | string | undefined
  readonly id?: string | undefined
  /** `MenuSearch`'s text. The caller owns it and draws the matching items. */
  readonly query?: string | undefined
  /** Maps the text typed in `MenuSearch` (and its clearing once the menu closed) to the caller's message. */
  readonly onQueryChange?: ((query: string) => NoInfer<Msg> | undefined) | undefined
  readonly children: (menu: MenuContext<Msg>) => View.Input<Msg>
}

/** The kit `Menu` parts this port uses. */
export interface KitMenuParts {
  readonly open: boolean
  readonly side: string
  readonly align: string
  readonly trigger: <B>(options: {
    readonly element: B
    readonly openOnHover?: boolean | undefined
    readonly delay?: number | undefined
    readonly closeDelay?: number | undefined
  }) => B
  readonly contextTrigger: <B>(element: B) => B
  readonly submenuTrigger: <B>(element: B) => B
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
  readonly item: <B>(options: { readonly element: B; readonly value: string; readonly closeOnClick?: boolean | undefined }) => B
  readonly checkboxItem: <B>(options: { readonly element: B; readonly value: string; readonly closeOnClick?: boolean | undefined }) => B
  readonly radioItem: <B>(options: { readonly element: B; readonly value: string; readonly closeOnClick?: boolean | undefined }) => B
  readonly input: <B>(element: B) => B
}

/** A picked item's handler: its own message, from the checked state the kit reports. */
type PickHandler<Msg> = (checked: boolean | undefined) => NoInfer<Msg> | undefined

/** What the parts need from their `Menu` (or `MenuSub`). */
export interface MenuContext<Msg> {
  readonly h: Html.H<Msg>
  readonly opened: boolean
  readonly theme: MantineTheme
  readonly unstyled: boolean
  readonly getStyles: (
    selector: MenuSelector,
    options?: { readonly className?: string | undefined; readonly style?: Html.Style | undefined }
  ) => ResolvedStyles
  readonly kit: KitMenuParts
  readonly dropdown: DropdownConfig
  readonly closeOnItemClick: boolean
  readonly withInitialFocusPlaceholder: boolean
  readonly alignItemsLabels: "with-indicators" | "all" | "none"
  readonly checkIcon: View.Input<Msg> | undefined
  readonly hover: { readonly delay: number; readonly closeDelay: number } | undefined
  readonly entries: ReadonlyMap<string, MenuEntry>
  /** Per-item handlers, collected as the dropdown renders and read by the pick. */
  readonly picks: Map<string, PickHandler<Msg>>
  /** The menu's options, for its submenus. */
  readonly options: MenuOptions<Msg>
  /** Set in a submenu: the opener's value. */
  readonly parentItem?: string | undefined
  /** Set in a submenu: the menu it opens from. */
  readonly parent?: MenuContext<Msg> | undefined
  /** Set by `MenuCheckboxGroup`/`MenuRadioGroup` for the items inside. */
  readonly group?: MenuGroup<Msg> | undefined
}

type MenuGroup<Msg> =
  | { readonly _tag: "checkbox"; readonly value: ReadonlyArray<string>; readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined }
  | { readonly _tag: "radio"; readonly value: string | null; readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined }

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
  alignItemsLabels: "with-indicators",
  position: "bottom",
  offset: 8,
  arrowSize: 7,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  width: "max-content",
  zIndex: getDefaultZIndex("popover")
}

const subDefaults: Partial<MenuOptions<unknown>> = {
  position: "right-start",
  offset: 0,
  transitionProps: { duration: 0 },
  openDelay: 0
}

const menuRoot = <Msg>(
  h: Html.H<Msg>,
  options: MenuOptions<Msg>,
  parent: MenuContext<Msg> | undefined,
  parentItem: string | undefined
): View.Child<Msg> => {
  const props = parent === undefined
    ? useProps("Menu", defaultProps as Partial<MenuOptions<Msg>>, options)
    : useProps("MenuSub", { ...subDefaults, theme: parent.theme } as Partial<MenuOptions<Msg>>, {
      ...options,
      // Mantine's submenu is a Popover under the menu's context: the menu's Styles API applies.
      classNames: options.classNames ?? parent.options.classNames,
      styles: options.styles ?? parent.options.styles,
      unstyled: options.unstyled ?? parent.options.unstyled,
      closeOnItemClick: options.closeOnItemClick ?? parent.closeOnItemClick,
      loop: options.loop ?? parent.options.loop,
      alignItemsLabels: options.alignItemsLabels ?? parent.alignItemsLabels,
      checkIcon: options.checkIcon ?? parent.checkIcon
    })
  const getStyles = createStyles<MenuSelector, typeof props & BoxProps>({ name: "Menu", classes: MenuClasses, props })
  // The dropdown and arrow are Popover's, with the static selector `Menu` (a submenu's Popover keeps
  // Popover's own: `mantine-Popover-dropdown`).
  const getPopoverStyles = createStyles<"dropdown" | "arrow" | "overlay", typeof props & BoxProps>({
    name: parent === undefined ? "Menu" : "Popover",
    classes: PopoverClasses,
    // Mantine's Menu hands its resolved `classNames`/`styles` to the Popover too.
    props: { ...props, className: undefined },
    varsResolver: popoverVars as any,
    rootSelector: "dropdown"
  })
  const { side, align } = toPlacement(props.position, parent === undefined ? "bottom" : "right")
  const arrowSize = props.arrowSize ?? 7
  const positioning = toPositioning({
    offset: props.offset,
    withArrow: parent === undefined ? props.withArrow : false,
    arrowSize,
    middlewares: props.middlewares,
    shiftPadding: 5
  })
  const picks = new Map<string, PickHandler<Msg>>()
  // A submenu opens on hover and on a press of its item.
  const trigger = parent === undefined ? props.trigger ?? "click" : "click-hover"
  const request = (opened: boolean): Msg | undefined =>
    props.onChange !== undefined ? props.onChange(opened) : opened ? props.onOpen : props.onClose
  const hover = trigger === "hover" || trigger === "click-hover"
    ? { delay: props.openDelay ?? 0, closeDelay: props.closeDelay ?? 100 }
    : undefined
  const transitionProps: TransitionOverride<Msg> = props.transitionProps ?? { transition: "fade", duration: 150 }
  const duration = transitionProps.duration ?? 150
  const opened = props.opened && props.disabled !== true
  const key = props.key ?? ""
  return withTransition(h, {
    key: `${key}dropdown`,
    mounted: opened,
    ...transitionProps,
    respectReducedMotion: props.theme.respectReducedMotion === true,
    transition: transitionProps.transition || "fade",
    duration,
    exitDuration: typeof transitionProps.exitDuration === "number" ? transitionProps.exitDuration : duration,
    keepMounted: props.keepMounted,
    keepMountedMode: props.keepMountedMode,
    onEntered: transitionProps.onEntered ?? props.onEnterTransitionEnd,
    onExited: transitionProps.onExited ?? props.onExitTransitionEnd,
    view: (state: TransitionState) =>
      KitMenu(h, {
        ...(props.key === undefined ? {} : { key: props.key }),
        props: {
          open: opened,
          items: props.items.map((item) => ({
            value: item.value,
            label: item.label,
            disabled: item.disabled === true,
            ...(item.checked === undefined ? {} : { checked: item.checked })
          })),
          // Mantine's disabled menu leaves its target alone (no `disabled` on it): requests to open
          // are dropped below instead of the kit disabling its trigger.
          modal: false,
          // Mantine's items don't take focus on hover (only the arrows and typeahead move it).
          highlightItemOnHover: false,
          loopFocus: props.loop,
          // A root menu's focus return is Mantine's `useFocusReturn`, in `TrackDropdownFocus` below;
          // a submenu gives focus back to its item (Mantine's `focusParentItem`).
          finalFocus: parent === undefined ? false : props.returnFocus !== false,
          // Escape in a submenu closes the whole menu, as Mantine's root dropdown hears it too.
          ...(parent === undefined ? {} : { closeParentOnEsc: true }),
          holdExit: state.hold,
          ...(parentItem === undefined ? {} : { parentItem }),
          ...(hover === undefined || parent !== undefined ? {} : { openOnHover: true, delay: hover.delay, closeDelay: hover.closeDelay }),
          ...(parent !== undefined ? { delay: props.openDelay ?? 0, ...(props.closeDelay === undefined ? {} : { closeDelay: props.closeDelay }) } : {}),
          side,
          align,
          sideOffset: positioning.sideOffset,
          alignOffset: positioning.alignOffset,
          collisionPadding: positioning.collisionPadding,
          collisionAvoidance: positioning.collisionAvoidance,
          positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute",
          ...(props.id === undefined ? {} : { id: `${props.id}-dropdown` }),
          ...(props.query === undefined ? {} : { query: props.query, filter: null })
        },
        onEmit: {
          RequestedOpen: ({ reason }) =>
            props.opened || props.disabled === true || (trigger === "hover" && reason === "trigger-press")
              ? undefined
              : request(true),
          RequestedClose: ({ reason }) =>
            !props.opened ||
              // Mantine's hover menus don't close on a press of the target (`click-hover`'s press
              // only keeps it open once the pointer leaves).
              (parent === undefined && (trigger === "hover" || trigger === "click-hover") && reason === "trigger-press") ||
              (reason === "escape-key" && props.closeOnEscape === false) ||
              (reason === "outside-press" && props.closeOnClickOutside === false)
              ? undefined
              : request(false),
          Picked: ({ checked, value }) => {
            const pick = picks.get(value)
            return pick !== undefined ? pick(checked) : props.onItemClick?.(value)
          },
          Highlighted: () => undefined,
          RequestedQuery: ({ query }) => props.onQueryChange?.(query),
          Settled: () => undefined
        },
        view: (parts) => {
          const kit = parts as unknown as KitMenuParts
          const ctx: MenuContext<Msg> = {
            h,
            opened,
            theme: props.theme,
            unstyled: props.unstyled === true,
            getStyles: (selector, opts = {}) => getStyles(selector, { className: opts.className, style: opts.style }),
            kit,
            closeOnItemClick: props.closeOnItemClick !== false,
            withInitialFocusPlaceholder: props.withInitialFocusPlaceholder !== false,
            alignItemsLabels: props.alignItemsLabels ?? "with-indicators",
            checkIcon: props.checkIcon,
            hover,
            entries: new Map(props.items.map((item) => [item.value, item])),
            picks,
            options: props,
            parentItem,
            parent,
            dropdown: {
              theme: props.theme,
              getStyles: ((selector: "dropdown" | "arrow" | "overlay", opts: any = {}) => {
                const own = getPopoverStyles(selector, opts)
                if (selector !== "dropdown") return own
                // Menu's `classNames.dropdown`/`styles.dropdown`/`className` go with Menu's dropdown class.
                const menu = getStyles("dropdown", { withStaticClass: false })
                return { ...own, className: cx(own.className, menu.className), style: { ...own.style, ...menu.style } }
              }) as DropdownConfig["getStyles"],
              width: props.width,
              floatingStrategy: props.floatingStrategy,
              hideDetached: props.hideDetached !== false,
              withArrow: parent === undefined ? props.withArrow : false,
              arrowSize,
              arrowOffset: props.arrowOffset ?? 5,
              arrowRadius: props.arrowRadius ?? 0,
              arrowPosition: props.arrowPosition ?? "side",
              zIndex: props.zIndex ?? getDefaultZIndex("popover"),
              size: props.middlewares?.size === true,
              transition: state
            }
          }
          const root = h.div.style({ display: "contents" })
          // Escape inside the dropdown gives focus back, as Mantine's Popover does whatever
          // `returnFocus` says (a submenu's Escape is the kit's: it closes the submenu only).
          return (opened && parent === undefined
            ? root.onMount(TrackDropdownFocus({
              dropdownSelector: "[data-menu-dropdown]",
              closeOnEscape: props.closeOnEscape !== false,
              autofocus: false,
              // Mantine's items cancel `mousedown`: a press doesn't focus them.
              unfocusableSelector: "[data-menu-item]",
              returnSelector: "[data-menu-trigger]",
              returnFocus: props.returnFocus !== false
            }))
            : root).children(props.children(ctx))
        }
      }) as any
  }) as unknown as View.Child<Msg>
}

/** Mantine's `Menu`: the caller's target and dropdown, given the menu's context. */
export const Menu = <Msg>(h: Html.H<Msg>, options: MenuOptions<Msg>): View.Child<Msg> =>
  menuRoot(h, options, undefined, undefined)

/** Mantine's `MenuTarget`: the kit's trigger on the target's `<button>`, with `data-expanded`. */
export const MenuTarget = <Msg, B extends View.PartTarget<"button">>(
  menu: MenuContext<Msg>,
  element: B
): ReturnType<B["attr"]> =>
  menu.kit.trigger({
    element: (element as any).attr("data-expanded", menu.opened ? "true" : undefined),
    ...(menu.hover === undefined ? {} : { openOnHover: true, ...menu.hover })
  }) as unknown as ReturnType<B["attr"]>

/**
 * Mantine's `MenuContextMenu`: a right click (or a long press) on the
 * element opens the dropdown at that point.
 */
export const MenuContextMenu = <Msg, B extends View.PartTarget<"div">>(
  menu: MenuContext<Msg>,
  element: B,
  options: { readonly disabled?: boolean | undefined } = {}
): B =>
  options.disabled === true
    ? element
    : menu.kit.contextTrigger(
      (element as any)
        .attr("data-expanded", menu.opened ? "true" : undefined)
        // After the element's own style, as Mantine spreads `childProps.style` first.
        .attr("style", withTouchStyles((element as any).elementAttrs?.style))
    )

/**
 * The element `node` builds into, with `attrs` over the kit's: a forward
 * hook runs before the hooks set earlier (the kit part's), so it builds the
 * node first.
 */
const afterKit = (
  node: any,
  attrs: (kit: Readonly<Record<string, any>>) => Readonly<Record<string, string | undefined>>
): View.Element<any, any> => {
  const element = ViewModule.build(node, [])
  const merged: Record<string, string> = { ...element.attrs }
  for (const [name, value] of Object.entries(attrs(element.attrs))) {
    if (value === undefined) delete merged[name]
    else merged[name] = value
  }
  return { ...element, attrs: merged }
}

const dropdownMarkup = <Msg>(
  menu: MenuContext<Msg>,
  options: DropdownOptions,
  extra: Readonly<Record<string, string | undefined>>,
  withSearch = false
) => {
  const { h, kit } = menu
  return floatingDropdown(h, menu.dropdown, {
    side: kit.side,
    align: kit.align,
    // With a search field the kit makes its popup `role="presentation"` and
    // expects the items in a `list` part, which Mantine's DOM hasn't (the
    // field and the items are the dropdown's children): the dropdown keeps
    // the `menu` role, as Mantine's.
    popup: withSearch ? (b: any) => kit.popup(b).forward((node: any) => afterKit(node, () => ({ role: "menu" }))) : kit.popup,
    arrow: kit.arrow,
    wrap: (popup) =>
      kit.positioner(
        h.div.attr("style", popoverReset).attr("data-mantine-hide-detached", menu.dropdown.hideDetached === false ? undefined : "true")
      ).children(popup)
  }, { ...options, attrs: { tabindex: "-1", "data-menu-dropdown": "true", ...extra } })
}

const placeholder = <Msg>(menu: MenuContext<Msg>) =>
  menu.h.div
    .attrs({ role: "presentation", tabindex: "-1", "data-autofocus": "true", "data-mantine-stop-propagation": "true" })
    .style({ outline: "0" })

/**
 * Mantine's `MenuDropdown`: `.children(...)` lands in it, after the focus
 * placeholder (left out with `withSearch`, as Mantine leaves it out once a
 * `MenuSearch` is drawn).
 */
export const MenuDropdown = <Msg>(menu: MenuContext<Msg>, options: DropdownOptions & { readonly withSearch?: boolean | undefined } = {}) => {
  const { withSearch, ...rest } = options
  const dropdown = dropdownMarkup(menu, rest, {}, withSearch === true)
  return menu.withInitialFocusPlaceholder && withSearch !== true ? dropdown.children(placeholder(menu)) : dropdown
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
  /** Sent when this item is picked. */
  readonly onClick?: NoInfer<Msg> | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

const present = (input: unknown) => input !== undefined && input !== null && input !== false

/** The item's classes (with UnstyledButton's) and color variables, as Mantine's item. */
const itemStyles = <Msg>(menu: MenuContext<Msg>, options: {
  readonly color?: string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}) => {
  const { theme } = menu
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
  return { ...item, className: unstyled.className }
}

/** Whether a finished builder has children (Mantine draws the label only with `children`). */
const hasChildren = (node: unknown): boolean => ViewModule.build(node as any, []).children.length > 0

/**
 * Mantine's `MenuItem`. Returns the label: `.children(...)` lands in
 * `mantine-Menu-itemLabel`, which is left out when it gets none.
 */
export const MenuItem = <Msg>(menu: MenuContext<Msg>, options: MenuItemOptions<Msg>) => {
  const { h, theme } = menu
  if (options.onClick !== undefined) {
    const onClick = options.onClick
    menu.picks.set(options.value, () => onClick)
  }
  const disabled = options.disabled === true || menu.entries.get(options.value)?.disabled === true
  const label = applyBox(h.div, menu.getStyles("itemLabel"), { theme }).attr("data-menu-item-label", "true")
  return label.forward((labelNode) =>
    menu.kit.item({
      element: applyBox(h.div, itemStyles(menu, options), {
        mod: [{ disabled }, options.mod],
        box: options,
        theme,
        attrs: { "data-mantine-stop-propagation": "true" }
      }).children(
        menu.alignItemsLabels === "all" &&
          applyBox(h.div, menu.getStyles("itemIndicator"), { theme }).attr("data-placeholder", "true"),
        present(options.leftSection) &&
          applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "left" }, theme }).children(options.leftSection),
        hasChildren(labelNode) && labelNode,
        present(options.rightSection) &&
          applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "right" }, theme }).children(options.rightSection)
      ),
      value: options.value,
      closeOnClick: options.closeMenuOnClick ?? menu.closeOnItemClick
    }) as any
  )
}

export interface MenuSelectableItemOptions<Msg> extends Omit<MenuItemOptions<Msg>, "leftSection" | "onClick"> {
  /** The indicator while checked; the menu's `checkIcon` or Mantine's icon by default. */
  readonly checkIcon?: View.Input<Msg> | undefined
}

const selectableItem = <Msg>(
  menu: MenuContext<Msg>,
  options: MenuSelectableItemOptions<Msg>,
  kind: "checkbox" | "radio",
  pick: PickHandler<Msg>
) => {
  const { h, theme } = menu
  menu.picks.set(options.value, pick)
  const entry = menu.entries.get(options.value)
  const checked = entry?.checked === true
  const disabled = options.disabled === true || entry?.disabled === true
  const indicator = options.checkIcon ?? menu.checkIcon ??
    (kind === "checkbox" ? CheckIcon(h, { size: 10 }) : RadioIcon(h, { size: 5 }))
  const label = applyBox(h.div, menu.getStyles("itemLabel"), { theme }).attr("data-menu-item-label", "true")
  const part = kind === "checkbox" ? menu.kit.checkboxItem : menu.kit.radioItem
  return label.forward((labelNode) =>
    part({
      element: applyBox(h.div, itemStyles(menu, options), {
        mod: [{ checked, disabled }, options.mod],
        box: options,
        theme,
        attrs: { "data-mantine-stop-propagation": "true" }
      }).children(
        (menu.alignItemsLabels !== "none" || checked) &&
          applyBox(h.div, menu.getStyles("itemIndicator"), { mod: { checked }, theme }).children(checked ? indicator : null),
        hasChildren(labelNode) && labelNode,
        present(options.rightSection) &&
          applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "right" }, theme }).children(options.rightSection)
      ),
      value: options.value,
      // Mantine's selectable items close only with `closeMenuOnClick`.
      closeOnClick: options.closeMenuOnClick === true
    }) as any
  )
}

/**
 * Mantine's `MenuCheckboxItem`: `role="menuitemcheckbox"`, checked as its
 * entry in `items` says. A pick sends `onChange(checked)`, or toggles the
 * value in its `MenuCheckboxGroup`.
 */
export const MenuCheckboxItem = <Msg>(
  menu: MenuContext<Msg>,
  options: MenuSelectableItemOptions<Msg> & { readonly onChange?: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined }
) => {
  const group = menu.group?._tag === "checkbox" ? menu.group : undefined
  return selectableItem(menu, options, "checkbox", (checked) => {
    const next = checked ?? !(menu.entries.get(options.value)?.checked === true)
    if (options.onChange !== undefined) return options.onChange(next)
    if (group?.onChange !== undefined) {
      return group.onChange(
        group.value.includes(options.value) ? group.value.filter((v) => v !== options.value) : [...group.value, options.value]
      )
    }
    return menu.options.onItemClick?.(options.value)
  })
}

/**
 * Mantine's `MenuRadioItem`: `role="menuitemradio"`. A pick of an
 * unchecked item sends `onChange(value)`, or its `MenuRadioGroup`'s.
 */
export const MenuRadioItem = <Msg>(
  menu: MenuContext<Msg>,
  options: MenuSelectableItemOptions<Msg> & { readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined }
) => {
  const group = menu.group?._tag === "radio" ? menu.group : undefined
  return selectableItem(menu, options, "radio", () => {
    if (menu.entries.get(options.value)?.checked === true) return undefined
    if (options.onChange !== undefined) return options.onChange(options.value)
    if (group?.onChange !== undefined) return group.onChange(options.value)
    return menu.options.onItemClick?.(options.value)
  })
}

/**
 * Mantine's `MenuCheckboxGroup`: the checkbox items drawn with the context it
 * returns toggle their value in `value` and send `onChange(values)`.
 */
export const MenuCheckboxGroup = <Msg>(
  menu: MenuContext<Msg>,
  options: { readonly value: ReadonlyArray<string>; readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined }
): MenuContext<Msg> => ({ ...menu, group: { _tag: "checkbox", value: options.value, onChange: options.onChange } })

/**
 * Mantine's `MenuRadioGroup`: the radio items drawn with the context it
 * returns send `onChange(value)` when picked.
 */
export const MenuRadioGroup = <Msg>(
  menu: MenuContext<Msg>,
  options: { readonly value: string | null; readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined }
): MenuContext<Msg> => ({ ...menu, group: { _tag: "radio", value: options.value, onChange: options.onChange } })

/** Mantine's `MenuLabel`. */
export const MenuLabel = <Msg>(menu: MenuContext<Msg>, options: BoxProps & { readonly className?: string | undefined; readonly style?: Html.Style | undefined } = {}) =>
  applyBox(menu.h.div, menu.getStyles("label", options), { box: options, theme: menu.theme })

/** Mantine's `MenuDivider`. */
export const MenuDivider = <Msg>(menu: MenuContext<Msg>, options: BoxProps & { readonly className?: string | undefined; readonly style?: Html.Style | undefined } = {}) =>
  applyBox(menu.h.div, menu.getStyles("divider", options), { box: options, theme: menu.theme })

export interface MenuSearchOptions<Msg> extends BoxProps, StylesApiProps<"wrapper" | "input" | "section">, ThemeProps {
  readonly size?: MantineSize | (string & {}) | undefined
  readonly placeholder?: string | undefined
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  readonly variant?: string | undefined
  readonly radius?: MantineRadius | undefined
}

/**
 * Mantine's `MenuSearch`: Mantine's `Input` (static selector `Menu`) whose
 * field is the kit's filter input. The menu's `query` holds its text (the
 * kit's `query`, `filter: null`): draw only the matching items and list
 * them in `items`. Draw the dropdown with `withSearch: true`.
 */
export const MenuSearch = <Msg>(menu: MenuContext<Msg>, options: MenuSearchOptions<Msg> = {}) => {
  const { h } = menu
  const search = menu.getStyles("search")
  // The kit points the field's `aria-controls` at its `list` part, which
  // isn't drawn (see `MenuDropdown`'s `withSearch`): at the dropdown instead.
  const field = menu.kit.input(h.input).forward((node: any) =>
    afterKit(node, (attrs) => ({ "aria-controls": attrs["aria-controls"]?.replace(/-list$/, "") }))
  )
  return renderInputFrame(
    h,
    field as any,
    {
      // Input's own defaults.
      variant: "default",
      size: "sm",
      leftSectionPointerEvents: "none",
      rightSectionPointerEvents: "none",
      withAria: true,
      ...options,
      theme: menu.theme,
      classNames: { ...options.classNames, input: cx(search.className, options.classNames?.input) },
      styles: { ...options.styles, input: { ...(search.style as Html.Style), ...options.styles?.input } }
    } as any,
    {
      box: true,
      staticSelector: "Menu",
      fieldAttrs: {
        type: "search",
        placeholder: options.placeholder,
        "data-autofocus": "true",
        "data-mantine-stop-propagation": "true"
      }
    }
  )
}

export interface MenuSubOptions<Msg> extends Omit<MenuOptions<Msg>, "children" | "trigger"> {
  /** The value of the parent's item that opens this submenu (listed in the parent's `items`). */
  readonly value: string
  readonly children: (sub: MenuContext<Msg>) => View.Input<Msg>
}

/**
 * Mantine's `MenuSub`: a submenu opened from the parent's item `value`
 * (`right-start`, no offset, no transition by default). Its `opened` is the
 * caller's, as the root's.
 */
export const MenuSub = <Msg>(menu: MenuContext<Msg>, options: MenuSubOptions<Msg>): View.Child<Msg> =>
  menuRoot(menu.h, { ...options, key: options.key ?? `sub-${options.value}` }, menu, options.value)

/**
 * Mantine's `MenuSubItem` (inside `Menu.Sub.Target`): the parent's item that
 * opens the submenu, with the chevron as its right section by default.
 * `.children(...)` lands in its label.
 */
export const MenuSubItem = <Msg>(sub: MenuContext<Msg>, options: Omit<MenuItemOptions<Msg>, "value" | "onClick">) => {
  const menu = sub.parent ?? sub
  const { h, theme } = menu
  const value = sub.parentItem ?? ""
  const disabled = options.disabled === true || menu.entries.get(value)?.disabled === true
  const chevron = menu.getStyles("chevron")
  const label = applyBox(h.div, menu.getStyles("itemLabel"), { theme }).attr("data-menu-item-label", "true")
  return label.forward((labelNode) =>
    menu.kit.item({
      element: sub.kit.submenuTrigger(
        applyBox(h.div, itemStyles(menu, options), {
          mod: [{ disabled }, options.mod],
          box: options,
          theme,
          attrs: { "data-sub-menu-item": "true", "data-mantine-stop-propagation": "true" }
        }).children(
          menu.alignItemsLabels === "all" &&
            applyBox(h.div, menu.getStyles("itemIndicator"), { theme }).attr("data-placeholder", "true"),
          present(options.leftSection) &&
            applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "left" }, theme }).children(options.leftSection),
          hasChildren(labelNode) && labelNode,
          applyBox(h.div, menu.getStyles("itemSection"), { mod: { position: "right" }, theme }).children(
            present(options.rightSection)
              ? options.rightSection
              : AccordionChevron(h, { size: 14, style: chevron.style as Html.Style }).class(chevron.className)
          )
        )
      ),
      value,
      closeOnClick: options.closeMenuOnClick === true
    }) as any
  )
}

/** Mantine's `MenuSubDropdown`: the submenu's dropdown. */
export const MenuSubDropdown = <Msg>(sub: MenuContext<Msg>, options: DropdownOptions = {}) =>
  // Floating UI's `getFloatingProps` mark, as Mantine's submenu dropdown has it.
  dropdownMarkup(sub, options, { "data-floating-ui-focusable": "" })
