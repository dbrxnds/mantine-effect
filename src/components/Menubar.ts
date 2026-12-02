/**
 * Menubar — Mantine `Menubar` (with `MenubarMenu`, `MenubarTarget` and
 * `MenubarDropdown`) on Effect UI, built on the `@effect/ui-kit` headless
 * `Menubar` and the `Menu` port.
 *
 * Upstream: `@mantine/core/components/Menubar`. Same DOM: a root
 * (`role="menubar"`, `aria-orientation="horizontal"`, `data-menubar`, the
 * `Menubar` root class) around the menus; each target is an
 * `UnstyledButton` with the `Menubar` target class, `role="menuitem"`,
 * `data-menubar-target`, `data-menubar-id`, `data-expanded` and
 * `data-mantine-stop-propagation` while open; each dropdown is the Menu
 * dropdown with `data-menubar-dropdown`. The kit owns the roving tab stop,
 * the arrow keys between targets and between open menus, Home/End, and
 * opening the hovered target's menu once one is open; the caller owns which
 * menu is open:
 *
 *   Menubar(h, {
 *     openIndex: model.openMenu,
 *     onOpenChange: (index) => Msg.ChangedOpenMenu({ index }),
 *     children: (menubar) => [
 *       MenubarMenu(menubar, { index: 0, items: fileItems, children: (menu) => [
 *         MenubarTarget(menu, h.button.children("File")),
 *         MenubarDropdown(menu).children(MenuItem(menu, { value: "new" }).children("New"))
 *       ] }),
 *       MenubarMenu(menubar, { index: 1, items: editItems, children: … })
 *     ]
 *   })
 *
 * A letter on a target moves focus to the next enabled target whose label
 * starts with it (and opens its menu if one is open), as Mantine's
 * `MenubarTarget` typeahead does (`FocusMatchingTarget`).
 *
 * Transitions are Mantine's: a menu animates in only when none was open,
 * and out only when the bar closes (moving between menus is instant).
 * `trigger: "hover"` opens a target's menu on hover and closes it 120ms
 * after the pointer leaves the target and its dropdown.
 *
 * Declared divergences:
 * - State ownership (1): the caller owns `openIndex` (`defaultOpenIndex`
 *   isn't ported); the "previous open menu" Mantine keeps in a ref, and the
 *   hover close timer, are the `MenubarState` component's Model.
 * - Composition (2): the menus are parts of the context handed to
 *   `children`, and each `MenubarMenu` names its `index` (Mantine counts the
 *   targets in the DOM).
 * - Everything `Menu.ts` declares (kit trigger `<button>`, `<div>` items,
 *   top layer).
 */
import { Command, Subscription, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Menubar as KitMenubar } from "@effect/ui-kit"
import { Duration, Effect, Schema, Stream } from "effect"
import { MenubarClasses, UnstyledButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { Menu, type MenuContext, MenuDropdown, type MenuOptions, MenuTarget } from "./Menu.ts"
import type { DropdownOptions, FloatingPosition } from "./Popover.ts"

export type MenubarSelector = "root" | "target"

const MenubarStateMessage = UiSchema.TaggedEnum({
  ObservedOpenIndex: { index: Schema.NullOr(Schema.Number) },
  EnteredTarget: { index: Schema.Number },
  LeftTarget: {},
  EnteredDropdown: {},
  LeftDropdown: {},
  CompletedWaitBeforeClosing: { run: Schema.Number },
  PressedTargetKey: { index: Schema.Number, key: Schema.String },
  CompletedFocusMatchingTarget: { index: Schema.NullOr(Schema.Number) }
})

const MenubarStateEvents = UiSchema.TaggedEnum({
  RequestedOpen: { index: Schema.Number },
  RequestedClose: {}
})

const WaitBeforeClosing = Command.make(
  "WaitBeforeClosing",
  { args: { run: Schema.Number }, mode: "switch" },
  ({ run }) => Effect.as(Effect.sleep(Duration.millis(120)), MenubarStateMessage.CompletedWaitBeforeClosing({ run }))
)

/**
 * Mantine's `MenubarTarget` typeahead: from the target at `from`, focuses
 * the next enabled target of the bar `id` whose label starts with `char`,
 * and reports its index (`null` when none matches).
 */
const FocusMatchingTarget = Command.make(
  "FocusMatchingTarget",
  { args: { id: Schema.String, from: Schema.Number, char: Schema.String } },
  ({ char, from, id }) =>
    Effect.sync(() => {
      const prefix = `${id}-`
      const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-menubar-target]"))
        .filter((node) => node.getAttribute("data-menubar-id")?.startsWith(prefix) === true)
      const at = targets.findIndex((node) => node.getAttribute("data-menubar-id") === `${prefix}${from}`)
      for (let offset = 1; offset <= targets.length; offset += 1) {
        const node = targets[(at + offset) % targets.length]
        if (
          node !== undefined && !(node as HTMLButtonElement).disabled && !node.hasAttribute("data-disabled") &&
          (node.textContent ?? "").trim().toLowerCase().startsWith(char)
        ) {
          node.focus()
          return MenubarStateMessage.CompletedFocusMatchingTarget({
            index: Number(node.getAttribute("data-menubar-id")!.slice(prefix.length))
          })
        }
      }
      return MenubarStateMessage.CompletedFocusMatchingTarget({ index: null })
    })
)

/** Mantine's `isPrintableKey`: one character, not Space, no Ctrl/Meta/Alt. */
const isPrintableKey = (key: string, modified: boolean) => key.length === 1 && key !== " " && !modified

/**
 * What Mantine's Menubar keeps in refs and timeouts: the menu open before
 * the current one (enter animations run only from none), and the hover
 * trigger's close timer.
 */
export const MenubarState = Html.component({
  name: "MenubarState",
  props: Schema.Struct({ id: Schema.String, openIndex: Schema.NullOr(Schema.Number), hover: Schema.Boolean }),
  model: Schema.Struct({
    current: Schema.NullOr(Schema.Number),
    previous: Schema.NullOr(Schema.Number),
    run: Schema.Number
  }),
  message: MenubarStateMessage,
  events: MenubarStateEvents,
  restore: false
}).make({
  init: ({ props }) => ({ current: props.openIndex, previous: null, run: 0 }),
  update: ($, message) =>
    MenubarStateMessage.match(message, {
      ObservedOpenIndex: ({ index }) =>
        index === $.model.current ? $.model : $.evolve({ previous: $.model.current, current: index }),
      EnteredTarget: ({ index }) => {
        const cancelled = $.run(Command.interrupt(WaitBeforeClosing))
        return $.props.hover && $.props.openIndex !== index ? cancelled.emit(MenubarStateEvents.RequestedOpen({ index })) : cancelled
      },
      LeftTarget: () => {
        if (!$.props.hover) return $.model
        const run = $.model.run + 1
        return $.evolve({ run }).run(WaitBeforeClosing.make({ run }))
      },
      EnteredDropdown: () => $.run(Command.interrupt(WaitBeforeClosing)),
      LeftDropdown: () => {
        if (!$.props.hover) return $.model
        const run = $.model.run + 1
        return $.evolve({ run }).run(WaitBeforeClosing.make({ run }))
      },
      CompletedWaitBeforeClosing: ({ run }) =>
        run === $.model.run && $.props.openIndex !== null ? $.emit(MenubarStateEvents.RequestedClose()) : $.model,
      PressedTargetKey: ({ index, key }) =>
        $.run(FocusMatchingTarget.make({ id: $.props.id, from: index, char: key.toLowerCase() })),
      // With a menu open, the matched target's menu opens in its place.
      CompletedFocusMatchingTarget: ({ index }) =>
        index !== null && $.props.openIndex !== null && $.props.openIndex !== index
          ? $.emit(MenubarStateEvents.RequestedOpen({ index }))
          : $.model
    }),
  subscriptions: ({ props }) => [
    Subscription.make(
      "openIndex",
      props.openIndex,
      (index: number | null) => Stream.make(MenubarStateMessage.ObservedOpenIndex({ index }))
    )
  ],
  parts: (p, model) => ({
    /** The menu open before this render's (Mantine's `getPreviousOpenIndex`). */
    previousOpenIndex: model.current === p.props.openIndex ? model.previous : model.current,
    target: p.part((b: any, index: number) =>
      b.on("pointerenter", () => MenubarStateMessage.EnteredTarget({ index }))
        .on("pointerleave", () => MenubarStateMessage.LeftTarget())
        .on("keydown", ({ alt, ctrl, key, meta }: Html.KeyPayload) =>
          isPrintableKey(key, alt || ctrl || meta) ? MenubarStateMessage.PressedTargetKey({ index, key }) : undefined)
    ),
    dropdown: p.part((b: any) =>
      b.on("pointerenter", () => MenubarStateMessage.EnteredDropdown())
        .on("pointerleave", () => MenubarStateMessage.LeftDropdown())
    )
  })
})

export interface MenubarOptions<Msg> extends BoxProps, StylesApiProps<MenubarSelector>, ThemeProps {
  readonly key?: string | undefined
  /** The open menu's index, or `null`. The caller owns it. */
  readonly openIndex: number | null
  /** Maps the menu the user opens (or `null` to close) to the caller's message. */
  readonly onOpenChange?: ((index: number | null) => NoInfer<Msg> | undefined) | undefined
  /** `click` by default. */
  readonly trigger?: "click" | "hover" | undefined
  /** Arrow keys wrap around. `true` by default. */
  readonly loop?: boolean | undefined
  /** The menus' position, `bottom-start` by default. */
  readonly position?: FloatingPosition | undefined
  readonly children: (menubar: MenubarContext<Msg>) => View.Input<Msg>
}

/** What `MenubarMenu` needs from its `Menubar`. */
export interface MenubarContext<Msg> {
  readonly h: Html.H<Msg>
  readonly id: string
  readonly openIndex: number | null
  readonly previousOpenIndex: number | null
  readonly onOpenChange: ((index: number | null) => NoInfer<Msg> | undefined) | undefined
  readonly loop: boolean
  readonly position: FloatingPosition
  readonly unstyled: boolean
  readonly getStyles: ReturnType<typeof createStyles<MenubarSelector, any>>
  readonly theme: MenubarOptions<Msg>["theme"]
  readonly hoverTarget: <B>(element: B, index: number) => B
  readonly hoverDropdown: <B>(element: B) => B
}

/** A menu of the bar: `Menu`'s context plus the bar's. */
export interface MenubarMenuContext<Msg> extends MenuContext<Msg> {
  readonly menubar: MenubarContext<Msg>
  readonly index: number
}

export const Menubar = <Msg>(h: Html.H<Msg>, options: MenubarOptions<Msg>): View.Child<Msg> => {
  const props = useProps("Menubar", { trigger: "click", loop: true, position: "bottom-start" } as Partial<MenubarOptions<Msg>>, options)
  const getStyles = createStyles<MenubarSelector, typeof props>({ name: "Menubar", classes: MenubarClasses, props })
  const id = h.id("mantine-Menubar", props.key)
  return MenubarState(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { id, openIndex: props.openIndex, hover: props.trigger === "hover" },
    onEmit: {
      RequestedOpen: ({ index }) => props.onOpenChange?.(index),
      RequestedClose: () => props.onOpenChange?.(null)
    },
    view: (state) =>
      KitMenubar(h, {
        ...(props.key === undefined ? {} : { key: props.key }),
        props: { modal: false, loopFocus: props.loop !== false },
        view: (bar) => {
          const ctx: MenubarContext<Msg> = {
            h,
            id,
            openIndex: props.openIndex,
            previousOpenIndex: state.previousOpenIndex,
            onOpenChange: props.onOpenChange,
            loop: props.loop !== false,
            position: props.position ?? "bottom-start",
            unstyled: props.unstyled === true,
            getStyles,
            theme: props.theme,
            hoverTarget: (element, index) => state.target(element as any, index) as any,
            hoverDropdown: (element) => state.dropdown(element as any) as any
          }
          return bar.root(
            applyBox(h.div, getStyles("root"), { mod: props.mod, box: props, theme: props.theme })
              .attrs({ role: "menubar", "aria-orientation": "horizontal", "data-menubar": "true" })
          ).children(props.children(ctx))
        }
      })
  }) as unknown as View.Child<Msg>
}

export interface MenubarMenuOptions<Msg> extends Omit<MenuOptions<Msg>, "opened" | "onChange" | "trigger" | "children"> {
  /** This menu's place in the bar. */
  readonly index: number
  readonly children: (menu: MenubarMenuContext<Msg>) => View.Input<Msg>
}

/** Mantine's `MenubarMenu`: a `Menu` that is open while the bar's `openIndex` is its `index`. */
export const MenubarMenu = <Msg>(menubar: MenubarContext<Msg>, options: MenubarMenuOptions<Msg>): View.Child<Msg> => {
  const { children, index, transitionProps, ...rest } = options
  const duration = transitionProps?.duration ?? 150
  const exitDuration = transitionProps?.exitDuration ?? duration
  return Menu(menubar.h, {
    position: menubar.position,
    loop: menubar.loop,
    unstyled: menubar.unstyled,
    theme: menubar.theme,
    ...rest,
    key: rest.key ?? `menubar-${index}`,
    transitionProps: {
      ...transitionProps,
      duration: menubar.previousOpenIndex === null ? duration : 0,
      exitDuration: menubar.openIndex === null ? exitDuration : 0
    },
    opened: menubar.openIndex === index,
    onChange: (opened) =>
      opened ? menubar.onOpenChange?.(index) : menubar.openIndex === index ? menubar.onOpenChange?.(null) : undefined,
    trigger: "click",
    returnFocus: false,
    children: (menu) => children({ ...menu, menubar, index })
  })
}

/** Mantine's `MenubarTarget`: the menu's target in the bar, an `UnstyledButton` with the target class. */
export const MenubarTarget = <Msg, B extends View.PartTarget<"button">>(
  menu: MenubarMenuContext<Msg>,
  element: B,
  options: BoxProps & { readonly className?: string | undefined; readonly style?: Html.Style | undefined; readonly disabled?: boolean | undefined } = {}
): ReturnType<B["attr"]> => {
  const { menubar } = menu
  const target = menubar.getStyles("target", { className: options.className, style: options.style })
  const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme: menubar.theme, unstyled: menubar.unstyled, className: target.className }
  })("root", { focusable: true })
  const styled = applyBox(element as any, { ...target, className: cx(unstyled.className) }, {
    box: options,
    theme: menubar.theme,
    attrs: {
      "data-menubar-target": "true",
      "data-menubar-id": `${menubar.id}-${menu.index}`,
      "data-mantine-stop-propagation": menu.opened ? "true" : undefined
    }
  })
  return MenuTarget(menu, menubar.hoverTarget(options.disabled ? styled.disabled(true) : styled, menu.index)) as any
}

/** Mantine's `MenubarDropdown`: the menu's dropdown, marked as the bar's. */
export const MenubarDropdown = <Msg>(menu: MenubarMenuContext<Msg>, options: DropdownOptions = {}) =>
  menu.menubar.hoverDropdown(
    MenuDropdown(menu, {
      ...options,
      mod: [{ "data-menubar-dropdown": menu.menubar.id, "data-mantine-stop-propagation": true }, options.mod]
    })
  )
