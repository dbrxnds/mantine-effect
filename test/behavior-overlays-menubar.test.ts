// @vitest-environment happy-dom
import { Menu as MMenu, Menubar as MMenubar } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { MenuItem } from "../src/components/Menu.ts"
import { Menubar, MenubarDropdown, MenubarMenu, MenubarTarget } from "../src/components/Menubar.ts"
import { ARIA_STATES, behaviorParity, focus, hover, key, type Scenario, wait } from "./behavior.ts"
import { leave, popoverProjection, press, pressOutside } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

const MENUS = [
  { label: "File", items: ["New", "Open", "Save"] },
  { label: "Edit", items: ["Undo", "Redo"] },
  { label: "View", items: ["Zoom"] }
]

/** The menus' projection: Menu's (behavior-overlays-menu), as each menu of the bar is a `Menu`. */
const menubarProjection: Scenario["project"] = {
  ...popoverProjection,
  unwrap: (node) => popoverProjection.unwrap!(node) && node.attrs["data-autofocus"] === undefined,
  drop: (node) => node.attrs["data-autofocus"] !== undefined && node.attrs.role === "presentation",
  tags: (node) => (typeof node.attrs.role === "string" && node.attrs.role.startsWith("menuitem") && node.attrs["data-menu-item"] !== undefined ? "div" : undefined),
  // The kit's ARIA and state attributes on the targets and items (Menu.ts' and Menubar.ts' headers).
  ignore: ["tabindex", "type", "disabled", "data-menu-item", "aria-orientation", "aria-controls", "aria-haspopup"],
  ignoreWhere: (node, attr) =>
    popoverProjection.ignoreWhere!(node, attr) || (node.attrs.role === "menu" && attr === "data-live-focus"),
  // Generated ids on both sides, and the kit menubar's state attributes (as `test/menubar.test.ts`).
  ignoreData: ["data-menubar-id", "data-menubar-dropdown", "data-unchecked", "data-has-submenu-open", "data-modal", "data-menubar-trigger"]
}

const menubar = (props: Props, steps: Scenario["steps"], options: { readonly ignoreFocus?: boolean } = {}): Scenario => ({
  initial: { open: null },
  mantine: (s, set) =>
    m(
      MMenubar,
      { ...props, openIndex: s.open, onOpenChange: set("open") },
      ...MENUS.map((menu, index) =>
        m(
          MMenubar.Menu,
          { key: index },
          m(MMenubar.Target, null, menu.label),
          m(MMenubar.Dropdown, null, ...menu.items.map((item) => m(MMenu.Item, { key: item, onClick: () => set("picked")(item) }, item)))
        )
      )
    ),
  port: (M, h, s, set) =>
    Menubar(h, {
      theme: (M as any).theme,
      ...(props as any),
      openIndex: s.open as number | null,
      onOpenChange: set("open"),
      children: (bar) =>
        MENUS.map((menu, index) =>
          MenubarMenu(bar, {
            index,
            items: menu.items.map((item) => ({ value: item, label: item })),
            children: (inner) => [
              MenubarTarget(inner, h.button.children(menu.label)),
              MenubarDropdown(inner).children(...menu.items.map((item) => MenuItem(inner, { value: item, onClick: set("picked")(item) }).children(item)))
            ]
          })
        )
    }),
  steps,
  project: options.ignoreFocus
    ? { ...menubarProjection, ignore: [...menubarProjection!.ignore!, "data-live-focus"] }
    : menubarProjection,
  keep: ARIA_STATES
})

const target = (index: number) => press("[data-menubar-target]", index)

describe("Menubar behavior", () => {
  it.live("a press opens a menu, a press again closes it", () =>
    behaviorParity(menubar({}, [target(0), wait(30), target(0), wait(30)], { ignoreFocus: true })))

  it.live("with one open, hovering another target switches to it", () =>
    behaviorParity(menubar({}, [target(0), wait(30), hover("[data-menubar-target]", 1), wait(30)], { ignoreFocus: true })))

  it.live("with none open, hovering a target does nothing (click trigger)", () =>
    behaviorParity(menubar({}, [hover("[data-menubar-target]", 1), wait(30)])))

  it.live("trigger: hover opens on hover, closes 120ms after leaving", () =>
    behaviorParity(menubar({ trigger: "hover" }, [hover("[data-menubar-target]", 0), wait(30), leave("[data-menubar-target]"), wait(30), wait(300)], { ignoreFocus: true })))

  it.live("a pick closes the bar's menu", () =>
    behaviorParity(menubar({}, [target(0), wait(30), press("[role=menuitem][data-menu-item]", 1), wait(30)], { ignoreFocus: true })))

  it.live("a press outside closes it", () =>
    behaviorParity(menubar({}, [target(1), wait(30), pressOutside(), wait(30)], { ignoreFocus: true })))

  it.live("arrows move along the closed bar, wrapping; Home and End", () =>
    behaviorParity(menubar({}, [
      focus("[data-menubar-target]"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowRight"),
      key("ArrowLeft"),
      key("End"),
      key("Home")
    ])))

  it.live("loop: false stops at the ends", () =>
    behaviorParity(menubar({ loop: false }, [focus("[data-menubar-target]"), key("ArrowLeft"), key("End"), key("ArrowRight")])))

  it.live("ArrowDown opens the focused target's menu on its first item", () =>
    behaviorParity(menubar({}, [focus("[data-menubar-target]"), key("ArrowDown"), wait(80)])))

  it.live("with a menu open, ArrowRight in it moves to the next menu", () =>
    behaviorParity(menubar({}, [focus("[data-menubar-target]"), key("ArrowDown"), wait(80), key("ArrowRight"), wait(80), key("ArrowLeft"), wait(80)])))

  it.live("Escape in a menu closes it and focuses its target", () =>
    behaviorParity(menubar({}, [focus("[data-menubar-target]", 1), key("Enter"), wait(80), key("Escape"), wait(30)])))

  it.live("Enter on an item picks it", () =>
    behaviorParity(menubar({}, [focus("[data-menubar-target]"), key("ArrowDown"), wait(80), key("ArrowDown"), key("Enter"), wait(30)])))

  it.live("a letter on the bar moves to the target it starts", () =>
    behaviorParity(menubar({}, [focus("[data-menubar-target]"), key("v"), key("e")])))
})
