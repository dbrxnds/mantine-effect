// @vitest-environment happy-dom
import { Menu as MMenu } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import {
  MenuCheckboxItem,
  MenuContextMenu,
  MenuDivider,
  MenuDropdown,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSearch,
  MenuSub,
  MenuSubDropdown,
  MenuSubItem,
  MenuTarget
} from "../src/components/Menu.ts"
import { ARIA_STATES, behaviorParity, focus, hover, key, type Scenario, step, type, wait } from "./behavior.ts"
import { fire, kitWrapper, leave, popoverProjection, press, pressOutside } from "./behaviorOverlays.ts"
import type { NormalNode } from "./parity.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

// As `test/menu.test.ts`' parity: declared, items are kit `<div>`s (Mantine: `<button>`) whose
// `data-menu-item` holds the value and whose `tabindex` is the kit's roving one; a disabled item
// has `aria-disabled` + `data-disabled` instead of `disabled`; the kit's trigger sets `type`.
// Declared (the kit owns focus): a menu opened with the pointer has focus on its dropdown in the
// kit, on the dropdown's focus placeholder in Mantine; both draw no ring. The placeholder (whose
// markup `test/menu.test.ts` compares) is left out on both sides, and so is the focus mark on the
// port's dropdown.
const menuProjection = {
  ...popoverProjection,
  unwrap: (node: NormalNode) => kitWrapper(node) && node.attrs["data-autofocus"] === undefined,
  drop: (node: NormalNode) => node.attrs["data-autofocus"] !== undefined && node.attrs.role === "presentation",
  // The kit writes the menu's ARIA and leaves `aria-orientation` off a vertical menu (ARIA's
  // default); Mantine writes `aria-orientation="vertical"`.
  ignoreWhere: (node: NormalNode, attr: string) =>
    popoverProjection.ignoreWhere!(node, attr) ||
    (node.attrs.role === "menu" && attr === "data-live-focus"),
  tags: (node: NormalNode) => (typeof node.attrs.role === "string" && node.attrs.role.startsWith("menuitem") ? "div" : undefined),
  ignore: ["tabindex", "type", "disabled", "data-menu-item", "aria-orientation"],
  // The kit's own state attribute on an unchecked checkbox/radio item (Mantine writes only `data-checked`).
  ignoreData: ["data-unchecked"]
}

const items = [
  { value: "settings", label: "Settings" },
  { value: "messages", label: "Messages" },
  { value: "gallery", label: "Gallery" },
  { value: "delete", label: "Delete", disabled: true },
  { value: "search", label: "Search" }
]
const enabledItems = items.filter((item) => item.disabled !== true)

/**
 * Logs only changes of `key` on Mantine's side (see `menu`'s `dedupe`):
 * `seen` holds the last value logged, across calls within one render.
 */
const changes = (seen: Record<string, unknown>, set: any, key: string) => (value: unknown) => {
  if ((seen[key] ?? false) !== value) {
    seen[key] = value
    set(key)(value)
  }
}

/** Mantine's Menu, uncontrolled and reporting through `onChange`; the port's, controlled by it. */
const menu = (options: {
  readonly props?: Props
  readonly mantineProps?: (set: any) => Props
  readonly portProps?: (set: any) => Props
  readonly itemProps?: Record<string, Props>
  readonly items?: typeof items
  /**
   * Mantine's hover menus call `onChange(true)` when the pointer enters an
   * open menu's target again, and `onChange(false)` when it leaves one that
   * hasn't opened yet (useDelayedHover runs open/close whatever the state):
   * Mantine's quirk, not copied (effect-ui-way.md). Its side logs changes only.
   */
  readonly dedupe?: boolean
  /** Leaves focus out of the comparison, for a reason the scenario states. */
  readonly ignoreFocus?: boolean
  readonly steps: Scenario["steps"]
}): Scenario => {
  const list = options.items ?? items
  const seen: Record<string, unknown> = {}
  return {
    initial: { opened: false },
    mantine: (_s, set) =>
      m(
        MMenu,
        { ...options.props, ...options.mantineProps?.(set), onChange: options.dedupe ? changes(seen, set, "opened") : set("opened") },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(
          MMenu.Dropdown,
          null,
          m(MMenu.Label, null, "Application"),
          ...list.map((item) =>
            m(MMenu.Item, {
              key: item.value,
              disabled: item.disabled,
              onClick: () => set("clicked")(item.value),
              ...options.itemProps?.[item.value]
            }, item.label)
          ),
          m(MMenu.Divider, null)
        )
      ),
    port: (M, h, s, set) =>
      M.Menu(h, {
        ...(options.props as any),
        ...options.portProps?.(set),
        opened: s.opened as boolean,
        onChange: set("opened"),
        items: list,
        children: (menu) => [
          MenuTarget(menu, h.button.children("Open")),
          MenuDropdown(menu).children(
            MenuLabel(menu).children("Application"),
            ...list.map((item) =>
              MenuItem(menu, {
                value: item.value,
                disabled: item.disabled,
                onClick: set("clicked")(item.value),
                ...(options.itemProps?.[item.value] as any)
              }).children(item.label)
            ),
            MenuDivider(menu)
          )
        ]
      }),
    steps: options.steps,
    project: options.ignoreFocus ? { ...menuProjection, ignore: [...menuProjection.ignore, "data-live-focus"] } : menuProjection,
    keep: ARIA_STATES
  }
}

const target = press("[aria-haspopup]")
const item = (index: number) => press("[role=menuitem]", index)
const arrows = (...keys: Array<string>) => keys.map((name) => key(name))

describe("Menu behavior", () => {
  it.live("target press toggles it", () => behaviorParity(menu({ steps: [target, target, target] })))

  it.live("an item press reports it and closes the menu, focus back on the target", () =>
    behaviorParity(menu({ steps: [target, item(1), wait(20)] })))

  it.live("a disabled item press does nothing", () => behaviorParity(menu({ steps: [target, item(3)] })))

  // The kit owns the keyboard (Menu.ts' header): its arrows, Home and End reach disabled items too
  // (ARIA's practice), Mantine's skip them. Navigation is compared over enabled items.
  it.live("arrows move focus through the items, looping", () =>
    behaviorParity(menu({
      items: enabledItems,
      steps: [target, ...arrows("ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp", "ArrowUp")]
    })))

  // ArrowUp from a menu with nothing highlighted goes to the last item in the kit, to the first in
  // Mantine (its dropdown's handler focuses the first item for both arrows): the kit's keyboard.

  // Tab: the kit closes the menu and moves focus on from the target (a `focus-out` close); Mantine's
  // focus trap keeps focus in the dropdown. The kit owns focus (Menu.ts' header): not compared.

  it.live("Home and End", () =>
    behaviorParity(menu({ items: enabledItems, steps: [target, key("ArrowDown"), key("End"), key("Home"), key("End")] })))

  it.live("loop: false stops at the ends", () =>
    behaviorParity(menu({
      props: { loop: false },
      items: enabledItems,
      steps: [target, key("ArrowDown"), key("ArrowUp"), key("End"), key("ArrowDown")]
    })))

  it.live("Enter picks the focused item", () =>
    behaviorParity(menu({ items: enabledItems, steps: [target, key("ArrowDown"), key("ArrowDown"), key("Enter"), wait(20)] })))

  it.live("Space picks the focused item", () =>
    behaviorParity(menu({ items: enabledItems, steps: [target, key("ArrowDown"), key(" "), wait(20)] })))

  // Typeahead is the kit's too: single letters and repeated letters cycle as Mantine's; a longer
  // buffer that still matches the focused item keeps it in the kit, where Mantine restarts from
  // the first item, so that isn't compared.
  it.live("typeahead focuses the matching item", () =>
    behaviorParity(menu({
      items: enabledItems,
      steps: [target, type("m"), type("g"), wait(600), type("s"), type("s"), type("s"), wait(600), type("ga")]
    })))

  it.live("Escape closes it and focus goes back to the target", () =>
    behaviorParity(menu({ steps: [target, key("ArrowDown"), key("Escape"), wait(20)] })))

  it.live("Escape right after opening", () => behaviorParity(menu({ steps: [target, key("Escape"), wait(20)] })))

  it.live("a press outside closes it", () => behaviorParity(menu({ steps: [target, pressOutside(), wait(20)] })))

  // A press on an item that keeps the menu open highlights (focuses) it in the kit; Mantine's items
  // cancel the press's focus. The kit owns the highlight (Menu.ts' header): focus isn't compared.
  it.live("closeOnItemClick: false keeps it open", () =>
    behaviorParity(menu({ props: { closeOnItemClick: false }, ignoreFocus: true, steps: [target, item(0), item(1)] })))

  it.live("closeMenuOnClick on one item", () =>
    behaviorParity(menu({
      itemProps: { settings: { closeMenuOnClick: false } },
      ignoreFocus: true,
      steps: [target, item(0), item(1)]
    })))

  it.live("closeMenuOnClick: true overrides closeOnItemClick: false", () =>
    behaviorParity(menu({ props: { closeOnItemClick: false }, itemProps: { messages: { closeMenuOnClick: true } }, steps: [target, item(1)] })))

  it.live("closeOnEscape: false", () =>
    behaviorParity(menu({ props: { closeOnEscape: false }, steps: [target, key("ArrowDown"), key("Escape")] })))

  it.live("closeOnClickOutside: false", () =>
    behaviorParity(menu({ props: { closeOnClickOutside: false }, steps: [target, pressOutside()] })))

  it.live("returnFocus: false still returns focus on Escape", () =>
    behaviorParity(menu({ props: { returnFocus: false }, steps: [target, key("ArrowDown"), key("Escape"), wait(20)] })))

  it.live("returnFocus: false leaves focus on an item pick", () =>
    behaviorParity(menu({ props: { returnFocus: false }, steps: [target, key("ArrowDown"), key("Enter"), wait(20)] })))

  it.live("trigger hover opens on hover and closes after closeDelay", () =>
    behaviorParity(menu({
      props: { trigger: "hover" },
      dedupe: true,
      steps: [hover("[aria-haspopup]"), leave("[aria-haspopup]"), hover("[aria-haspopup]"), wait(120), leave("[aria-haspopup]"), wait(150)]
    })))

  it.live("trigger hover with openDelay", () =>
    behaviorParity(menu({
      props: { trigger: "hover", openDelay: 100, closeDelay: 0 },
      dedupe: true,
      steps: [hover("[aria-haspopup]"), leave("[aria-haspopup]"), wait(150), hover("[aria-haspopup]"), wait(150), leave("[aria-haspopup]")]
    })))

  it.live("trigger hover: a press doesn't toggle it", () =>
    behaviorParity(menu({ props: { trigger: "hover" }, dedupe: true, steps: [hover("[aria-haspopup]"), target, target] })))

  it.live("trigger hover: the pointer on the dropdown keeps it open", () =>
    behaviorParity(menu({
      props: { trigger: "hover" },
      dedupe: true,
      steps: [hover("[aria-haspopup]"), leave("[aria-haspopup]"), hover("[role=menu]"), wait(150), leave("[role=menu]"), wait(150)]
    })))

  it.live("trigger click-hover: a press keeps it open after the pointer leaves", () =>
    behaviorParity(menu({
      props: { trigger: "click-hover" },
      dedupe: true,
      steps: [hover("[aria-haspopup]"), target, leave("[aria-haspopup]"), wait(150), target]
    })))

  it.live("trigger click-hover: hovering opens, leaving closes", () =>
    behaviorParity(menu({
      props: { trigger: "click-hover" },
      dedupe: true,
      steps: [hover("[aria-haspopup]"), leave("[aria-haspopup]"), wait(150)]
    })))

  // Mantine's disabled Menu still reports `onChange(true)` and `aria-expanded="true"` on a press
  // (its own state opens; only the dropdown stays hidden): Mantine's bug, not copied. Its side is
  // controlled closed here, so the comparison is that nothing opens and the target stays usable.
  it.live("disabled: the target does nothing", () =>
    behaviorParity({
      ...menu({ props: { disabled: true }, steps: [target, focus("[aria-haspopup]"), key("Enter")] }),
      mantine: (_s, set) =>
        m(
          MMenu,
          { disabled: true, opened: false, onChange: () => {} },
          m(MMenu.Target, null, m("button", null, "Open")),
          m(MMenu.Dropdown, null, m(MMenu.Label, null, "Application"), ...items.map((it) => m(MMenu.Item, { key: it.value, disabled: it.disabled, onClick: () => set("clicked")(it.value) }, it.label)), m(MMenu.Divider, null))
        )
    }))

  // The kit opens a menu from the keyboard with its first item highlighted (ARIA's practice); Mantine
  // focuses the dropdown's placeholder, so ArrowDown goes to the first item there and to the second
  // here. The kit owns the keyboard (Menu.ts' header): focus isn't compared.
  it.live("keyboard: Enter and Space on the target open it", () =>
    behaviorParity(menu({ ignoreFocus: true, steps: [focus("[aria-haspopup]"), key("Enter"), key("Escape"), key(" ")] })))

  // Without `onChange`, the port's requests are `onOpen`/`onClose` (one event, one message: Menu.ts'
  // header), which here are logged as Mantine's `onOpen`/`onClose` callbacks are.
  it.live("onOpen and onClose", () =>
    behaviorParity({
      ...menu({ steps: [target, target, target, key("Escape"), target, pressOutside()] }),
      mantine: (_s, set) =>
        m(
          MMenu,
          { onOpen: () => set("opened")(true), onClose: () => set("opened")(false) },
          m(MMenu.Target, null, m("button", null, "Open")),
          m(MMenu.Dropdown, null, m(MMenu.Item, null, "One"))
        ),
      port: (M, h, s, set) =>
        M.Menu(h, {
          opened: s.opened as boolean,
          onOpen: set("opened")(true),
          onClose: set("opened")(false),
          items: [{ value: "one", label: "One" }],
          children: (menu) => [MenuTarget(menu, h.button.children("Open")), MenuDropdown(menu).children(MenuItem(menu, { value: "one" }).children("One"))]
        })
    }))

  // Mantine turns its focus trap off with keepMounted, so focus stays on the target; the kit moves
  // focus into any menu a press opens (Mantine's `trapFocus` has no kit equivalent): not compared.
  it.live("keepMounted: the dropdown stays, hidden", () =>
    behaviorParity(menu({ props: { keepMounted: true }, ignoreFocus: true, steps: [target, target] })))
})
describe("Menu checkbox and radio items behavior", () => {
  const selectable = (steps: Scenario["steps"], ignoreFocus = false): Scenario => ({
    initial: { opened: false, wrap: false, theme: "light" },
    mantine: (s, set) =>
      m(
        MMenu,
        { onChange: set("opened") },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(
          MMenu.Dropdown,
          null,
          m(MMenu.CheckboxItem, { checked: s.wrap, onChange: set("wrap") }, "Wrap"),
          m(
            MMenu.RadioGroup,
            { value: s.theme, onChange: set("theme") },
            m(MMenu.RadioItem, { value: "light" }, "Light"),
            m(MMenu.RadioItem, { value: "dark" }, "Dark")
          )
        )
      ),
    port: (M, h, s, set) =>
      M.Menu(h, {
        opened: s.opened as boolean,
        onChange: set("opened"),
        items: [
          { value: "wrap", label: "Wrap", checked: s.wrap as boolean },
          { value: "light", label: "Light", checked: s.theme === "light" },
          { value: "dark", label: "Dark", checked: s.theme === "dark" }
        ],
        children: (menu) => {
          const radios = MenuRadioGroup(menu, { value: s.theme as string, onChange: set("theme") })
          return [
            MenuTarget(menu, h.button.children("Open")),
            MenuDropdown(menu).children(
              MenuCheckboxItem(menu, { value: "wrap", onChange: set("wrap") }).children("Wrap"),
              MenuRadioItem(radios, { value: "light" }).children("Light"),
              MenuRadioItem(radios, { value: "dark" }).children("Dark")
            )
          ]
        }
      }),
    steps,
    project: ignoreFocus ? { ...menuProjection, ignore: [...menuProjection.ignore, "data-live-focus"] } : menuProjection,
    keep: ARIA_STATES
  })
  const checkbox = press("[role=menuitemcheckbox]")
  const radio = (index: number) => press("[role=menuitemradio]", index)

  // A pressed item that keeps the menu open is highlighted (focused) by the kit; Mantine's items
  // cancel the press's focus. The kit owns the highlight (Menu.ts' header): focus isn't compared.
  it.live("a checkbox item toggles and keeps the menu open", () => behaviorParity(selectable([target, checkbox, checkbox], true)))

  it.live("a radio item picks its value and keeps the menu open", () =>
    behaviorParity(selectable([target, radio(1), radio(1), radio(0)], true)))

  it.live("arrows over checkbox and radio items, Enter on a radio", () =>
    behaviorParity(selectable([target, key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("Enter"), key("ArrowUp"), key(" ")])))

  it.live("Enter and Space on a checkbox item", () =>
    behaviorParity(selectable([target, key("ArrowDown"), key("Enter"), key(" ")])))
})

describe("Menu submenus behavior", () => {
  /**
   * `quietCloses`: close requests aren't logged (the DOM still shows them).
   * A pick in the submenu closes the whole menu: the kit sends the root's
   * close before the item's message (Mantine: the item's `onClick` first),
   * and the port also asks to close the submenu, whose `opened` the caller
   * owns (Mantine's uncontrolled submenu just unmounts).
   */
  const withSub = (steps: Scenario["steps"], options: { readonly quietCloses?: boolean } = {}): Scenario => {
    const seen: Record<string, unknown> = {}
    return {
    initial: { opened: false, sub: false },
    mantine: (_s, set) =>
      m(
        MMenu,
        { onChange: (opened: boolean) => (opened || !options.quietCloses) && set("opened")(opened) },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(
          MMenu.Dropdown,
          null,
          m(MMenu.Item, { onClick: () => set("clicked")("new") }, "New"),
          m(
            MMenu.Sub,
            // Floating UI's hover reports the submenu's opening twice (pointer and mouse enter):
            // Mantine's quirk, its side logs changes only.
            { onChange: (opened: boolean) => (opened || !options.quietCloses) && changes(seen, set, "sub")(opened) },
            m(MMenu.Sub.Target, null, m(MMenu.Sub.Item, null, "Share")),
            m(
              MMenu.Sub.Dropdown,
              null,
              m(MMenu.Item, { onClick: () => set("clicked")("email") }, "Email"),
              m(MMenu.Item, { onClick: () => set("clicked")("link") }, "Link")
            )
          ),
          m(MMenu.Item, { onClick: () => set("clicked")("quit") }, "Quit")
        )
      ),
    port: (M, h, s, set, put) =>
      M.Menu(h, {
        opened: s.opened as boolean,
        onChange: (opened) => (opened || !options.quietCloses ? set("opened")(opened) : put("opened", false)),
        items: [{ value: "new", label: "New" }, { value: "share", label: "Share" }, { value: "quit", label: "Quit" }],
        children: (menu) => [
          MenuTarget(menu, h.button.children("Open")),
          MenuDropdown(menu).children(
            MenuItem(menu, { value: "new", onClick: set("clicked")("new") }).children("New"),
            MenuSub(menu, {
              value: "share",
              opened: s.sub as boolean,
              onChange: (opened) => (opened || !options.quietCloses ? set("sub")(opened) : put("sub", false)),
              items: [{ value: "email", label: "Email" }, { value: "link", label: "Link" }],
              children: (sub) => [
                MenuSubItem(sub, {}).children("Share"),
                MenuSubDropdown(sub).children(
                  MenuItem(sub, { value: "email", onClick: set("clicked")("email") }).children("Email"),
                  MenuItem(sub, { value: "link", onClick: set("clicked")("link") }).children("Link")
                )
              ]
            }),
            MenuItem(menu, { value: "quit", onClick: set("clicked")("quit") }).children("Quit")
          )
        ]
      }),
    steps,
    project: menuProjection,
    keep: ARIA_STATES
    }
  }
  const subItem = "[data-sub-menu-item]"

  it.live("hovering the sub item opens the submenu, leaving it closes it", () =>
    behaviorParity(withSub([target, hover(subItem), leave(subItem)])))

  it.live("an item of the submenu picks and closes everything", () =>
    behaviorParity(withSub([target, hover(subItem), press("[role=menuitem]", 2), wait(20)], { quietCloses: true })))

  it.live("ArrowRight opens the submenu on its first item, ArrowLeft goes back", () =>
    behaviorParity(withSub([target, key("ArrowDown"), key("ArrowDown"), key("ArrowRight"), wait(30), key("ArrowDown"), key("ArrowLeft"), wait(30)])))

  it.live("Escape in the submenu", () =>
    behaviorParity(withSub([target, key("ArrowDown"), key("ArrowDown"), key("ArrowRight"), wait(30), key("Escape"), wait(20)])))

  it.live("Enter on the submenu's item", () =>
    behaviorParity(withSub([target, key("ArrowDown"), key("ArrowDown"), key("ArrowRight"), wait(30), key("Enter"), wait(20)], { quietCloses: true })))
})

describe("Menu.ContextMenu behavior", () => {
  const contextMenu = (props: Props, steps: Scenario["steps"], areaDisabled = false): Scenario => ({
    initial: { opened: false },
    mantine: (_s, set) =>
      m(
        MMenu,
        { ...props, onChange: set("opened") },
        m(MMenu.ContextMenu, { disabled: areaDisabled }, m("div", { className: "area" }, "Right click here")),
        m(MMenu.Dropdown, null, m(MMenu.Item, { onClick: () => set("clicked")("copy") }, "Copy"))
      ),
    port: (M, h, s, set) =>
      M.Menu(h, {
        ...(props as any),
        opened: s.opened as boolean,
        onChange: set("opened"),
        items: [{ value: "copy", label: "Copy" }],
        children: (menu) => [
          MenuContextMenu(menu, h.div.class("area").children("Right click here"), { disabled: areaDisabled }),
          MenuDropdown(menu).children(MenuItem(menu, { value: "copy", onClick: set("clicked")("copy") }).children("Copy"))
        ]
      }),
    steps,
    // The kit's `data-menu-context` on the area, and its `tabindex="0"` (left out by `menuProjection`
    // already): the kit lets the keyboard reach the area and open the menu with the ContextMenu key or
    // Shift+F10 (Menu.ts' header).
    project: { ...menuProjection, ignoreData: [...menuProjection.ignoreData!, "data-menu-context"] },
    keep: ARIA_STATES
  })
  const rightClick = fire("right click", ".area", () =>
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 40, clientY: 50 }))

  it.live("a right click opens it, an item press picks and closes it", () =>
    behaviorParity(contextMenu({}, [rightClick, press("[role=menuitem]"), wait(20)])))

  it.live("Escape and a press outside close it", () =>
    behaviorParity(contextMenu({}, [rightClick, key("Escape"), wait(20), rightClick, pressOutside(), wait(20)])))

  it.live("disabled on the area: a right click does nothing", () => behaviorParity(contextMenu({}, [rightClick], true)))

  it.live("a disabled menu: a right click does nothing", () =>
    behaviorParity(contextMenu({ disabled: true }, [rightClick])))

  it.live("arrows and Enter in a context menu", () =>
    behaviorParity(contextMenu({}, [rightClick, key("ArrowDown"), key("Enter"), wait(20)])))
})

describe("Menu.Search behavior", () => {
  const fruits = ["Apple", "Banana", "Blueberry", "Cherry"]
  /**
   * The highlighted item: Mantine's search marks it `data-menu-active`, the
   * kit `data-highlighted` (both kit-owned data, left out of the
   * projection), so this step copies each side's mark to `data-test-active`.
   */
  const markActive = step("mark the highlighted item", (root, side) => {
    for (const element of Array.from(root.querySelectorAll("[data-test-active]"))) element.removeAttribute("data-test-active")
    const active = root.querySelector(side === "mantine" ? "[data-menu-active]" : "[role=menuitem][data-highlighted]")
    active?.setAttribute("data-test-active", "true")
  })
  const search = (steps: Scenario["steps"]): Scenario => {
    const seen = { query: "" }
    return {
    initial: { opened: false, query: "" },
    mantine: (s, set) => {
      const shown = fruits.filter((fruit) => fruit.toLowerCase().includes((s.query as string).toLowerCase()))
      return m(
        MMenu,
        { onChange: set("opened") },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(
          MMenu.Dropdown,
          null,
          m(MMenu.Search, {
            placeholder: "Search",
            value: s.query,
            // Mantine clears the query once the menu closed even when it's already empty; the port
            // reports a query change only (Menu.ts' header): the empty-to-empty one isn't logged.
            onChange: (e: any) => e.currentTarget.value === "" && seen.query === "" ? undefined : set("query")(seen.query = e.currentTarget.value)
          }),
          ...shown.map((fruit) => m(MMenu.Item, { key: fruit, onClick: () => set("clicked")(fruit) }, fruit))
        )
      )
    },
    port: (M, h, s, set) => {
      const shown = fruits.filter((fruit) => fruit.toLowerCase().includes((s.query as string).toLowerCase()))
      return M.Menu(h, {
        opened: s.opened as boolean,
        onChange: set("opened"),
        query: s.query as string,
        onQueryChange: set("query"),
        items: shown.map((fruit) => ({ value: fruit, label: fruit })),
        children: (menu) => [
          MenuTarget(menu, h.button.children("Open")),
          MenuDropdown(menu, { withSearch: true }).children(
            MenuSearch(menu, { placeholder: "Search" }),
            ...shown.map((fruit) => MenuItem(menu, { value: fruit, onClick: set("clicked")(fruit) }).children(fruit))
          )
        ]
      })
    },
    steps,
    // The kit's searchbox: `role="searchbox"` and its own ARIA (Menu.ts' header, `MenuSearch`).
    project: { ...menuProjection, ignoreRoles: ["searchbox"] },
    keep: ARIA_STATES
  }
  }

  it.live("the search field takes focus, typing filters", () => behaviorParity(search([target, type("b"), type("l")])))

  it.live("arrows highlight items from the field, Enter picks", () =>
    behaviorParity(search([target, key("ArrowDown"), markActive, key("ArrowDown"), markActive, key("ArrowUp"), markActive, key("Enter"), wait(20)])))

  // Home and End with nothing highlighted, or once there's text, aren't compared: they move the
  // caret in the kit's field (Menu.ts' header), where Mantine's move the highlight to an end.
  it.live("Home, End and loop in the field", () =>
    behaviorParity(search([target, key("ArrowDown"), key("End"), markActive, key("ArrowDown"), markActive, key("Home"), markActive, key("ArrowUp"), markActive])))

  it.live("typing clears the highlight", () =>
    behaviorParity(search([target, key("ArrowDown"), markActive, type("b"), markActive, key("ArrowDown"), markActive, key("Enter"), wait(20)])))
})
