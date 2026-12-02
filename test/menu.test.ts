// @vitest-environment happy-dom
import { Menu as MMenu } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Menu as KitMenu, MenuEvents } from "@effect/ui-kit"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  Menu,
  MenuCheckboxGroup,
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
import type { NormalNode } from "./parity.ts"
import { m, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"
import { expectOverlayParity, KIT_VARS } from "./overlayParity.ts"
import { TrackDropdownFocus } from "../src/components/Popover.ts"

// ---------------------------------------------------------------------------
// Local helpers (shared overlay helpers live in each overlay test file)
// ---------------------------------------------------------------------------

// The port's kit wrappers: `display: contents` divs, portals and positioners.
const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined ||
    node.attrs["data-mantine-hide-detached"] !== undefined)

const findNodes = (nodes: ReadonlyArray<NormalNode | string>, match: (node: NormalNode) => boolean): Array<NormalNode> => {
  const out: Array<NormalNode> = []
  for (const node of nodes) {
    if (typeof node === "string") continue
    if (match(node)) out.push(node)
    out.push(...findNodes(node.children, match))
  }
  return out
}

/**
 * The inline styles of the elements with `className` on both sides, without
 * Floating UI's `top`/`left`, the `position` a dropdown needs inside the
 * kit's positioner (a declared divergence) and the kit's own variables.
 */
const expectStyleParity = (
  portView: (h: Html.H<never>) => unknown,
  mantineElement: Parameters<typeof renderMantine>[0],
  className: string,
  drop: ReadonlyArray<string> = ["top", "left", "position"]
) =>
  Effect.map(renderEffect(portView), (portHtml) => {
    const styles = (nodes: ReadonlyArray<NormalNode | string>) =>
      findNodes(nodes, (node) => ((node.attrs.class as ReadonlyArray<string> | undefined) ?? []).includes(className)).map((node) => {
        const style = { ...(node.attrs.style as Record<string, string> | undefined) }
        for (const name of drop) delete style[name]
        for (const name of KIT_VARS) delete style[name]
        return style
      })
    const mantineHtml = renderMantine(mantineElement)
    assert.deepStrictEqual(
      styles(normalizeEffect(portHtml)),
      styles(normalizeMantine(mantineHtml)),
      `port: ${portHtml}\nmantine: ${mantineHtml}`
    )
  })

/** Two animation frames: the Transition's wait for paint. */
const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire(16)
  yield* TestAnimationFrames.fire(16)
  yield* TestHost.settle
})

const menuWrapper = (node: NormalNode) => kitWrapper(node) && node.attrs["data-autofocus"] === undefined

const parityOptions = {
  unwrap: menuWrapper,
  // Declared: items are kit `<div>`s (Mantine: `<button>`), whose `data-menu-item` holds
  // the value and whose `tabindex` is the kit's roving one; a disabled item has
  // `aria-disabled` + `data-disabled` instead of `disabled`; the kit's trigger sets `type`.
  tags: (node: NormalNode) => (typeof node.attrs.role === "string" && node.attrs.role.startsWith("menuitem") ? "div" : undefined),
  ignore: ["tabindex", "type", "disabled", "data-menu-item"]
}

const items = [
  { value: "settings", label: "Settings" },
  { value: "messages", label: "Messages" },
  { value: "delete", label: "Delete", disabled: true }
]

const portMenu = (props: Record<string, unknown>, opened = true) => (h: Html.H<never>) =>
  Menu(h, {
    ...(props as any),
    opened,
    items,
    children: (menu) => [
      MenuTarget(menu, h.button.children("Open")),
      MenuDropdown(menu).children(
        MenuLabel(menu).children("Application"),
        MenuItem(menu, { value: "settings", leftSection: "⚙" }).children("Settings"),
        MenuItem(menu, { value: "messages", rightSection: "⌘K", color: "blue" }).children("Messages"),
        MenuDivider(menu),
        MenuItem(menu, { value: "delete", color: "red.4", disabled: true }).children("Delete")
      )
    ]
  })

const mantineMenu = (props: Record<string, unknown>, opened = true) =>
  m(
    MMenu,
    { withinPortal: false, ...props, opened },
    m(MMenu.Target, null, m("button", null, "Open")),
    m(
      MMenu.Dropdown,
      null,
      m(MMenu.Label, null, "Application"),
      m(MMenu.Item, { leftSection: "⚙" }, "Settings"),
      m(MMenu.Item, { rightSection: "⌘K", color: "blue" }, "Messages"),
      m(MMenu.Divider),
      m(MMenu.Item, { color: "red.4", disabled: true }, "Delete")
    )
  )

describe("Menu parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["radius, shadow, width, top-end", { radius: "md", shadow: "lg", width: 200, position: "top-end" }],
    ["with arrow", { withArrow: true }],
    ["zIndex, fixed", { zIndex: 50, floatingStrategy: "fixed" }],
    ["alignItemsLabels all", { alignItemsLabels: "all" }],
    ["no focus placeholder", { withInitialFocusPlaceholder: false }],
    ["styles api", { classNames: { item: "it", dropdown: "dd" }, styles: { label: { color: "red" } } }],
    ["transition", { transitionProps: { transition: "pop", duration: 90 } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectOverlayParity(portMenu(props), mantineMenu(props), parityOptions))
    it.effect(`${name}: dropdown styles`, () => expectStyleParity(portMenu(props), mantineMenu(props), "mantine-Menu-dropdown"))
  }

  it.effect("closed: nothing is drawn", () => expectOverlayParity(portMenu({}, false), mantineMenu({}, false), parityOptions))

  it.effect("an item without children has no label", () =>
    expectOverlayParity(
      (h) =>
        Menu(h, {
          opened: true,
          items: [{ value: "icon", label: "Icon" }],
          children: (menu) => [MenuTarget(menu, h.button.children("Open")), MenuDropdown(menu).children(MenuItem(menu, { value: "icon", leftSection: "★" }))]
        }),
      m(MMenu, { opened: true, withinPortal: false }, m(MMenu.Target, null, m("button", null, "Open")), m(MMenu.Dropdown, null, m(MMenu.Item, { leftSection: "★" }))),
      parityOptions
    ))

  it.effect("checkbox and radio items", () =>
    expectOverlayParity(
      (h) =>
        Menu(h, {
          opened: true,
          items: [
            { value: "wrap", label: "Wrap", checked: true },
            { value: "minimap", label: "Minimap", checked: false },
            { value: "light", label: "Light", checked: false },
            { value: "dark", label: "Dark", checked: true }
          ],
          children: (menu) => [
            MenuTarget(menu, h.button.children("Open")),
            MenuDropdown(menu).children(
              MenuCheckboxItem(menu, { value: "wrap", color: "teal" }).children("Wrap"),
              MenuCheckboxItem(menu, { value: "minimap", rightSection: "M" }).children("Minimap"),
              MenuRadioItem(menu, { value: "light" }).children("Light"),
              MenuRadioItem(menu, { value: "dark" }).children("Dark")
            )
          ]
        }),
      m(
        MMenu,
        { opened: true, withinPortal: false },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(
          MMenu.Dropdown,
          null,
          m(MMenu.CheckboxItem, { checked: true, color: "teal" }, "Wrap"),
          m(MMenu.CheckboxItem, { checked: false, rightSection: "M" }, "Minimap"),
          m(MMenu.RadioGroup, { value: "dark" }, m(MMenu.RadioItem, { value: "light" }, "Light"), m(MMenu.RadioItem, { value: "dark" }, "Dark"))
        )
      ),
      // The kit's `aria-checked`/`data-unchecked` on checkable items are kit attributes.
      { ...parityOptions, ignoreData: ["data-unchecked"] }
    ))

  it.effect("checkbox items with alignItemsLabels none, a custom checkIcon", () =>
    expectOverlayParity(
      (h) =>
        Menu(h, {
          opened: true,
          alignItemsLabels: "none",
          checkIcon: "✓",
          items: [{ value: "a", label: "A", checked: true }, { value: "b", label: "B" }],
          children: (menu) => [
            MenuTarget(menu, h.button.children("Open")),
            MenuDropdown(menu).children(MenuCheckboxItem(menu, { value: "a" }).children("A"), MenuCheckboxItem(menu, { value: "b" }).children("B"))
          ]
        }),
      m(
        MMenu,
        { opened: true, withinPortal: false, alignItemsLabels: "none", checkIcon: "✓" },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(MMenu.Dropdown, null, m(MMenu.CheckboxItem, { checked: true }, "A"), m(MMenu.CheckboxItem, { checked: false }, "B"))
      ),
      { ...parityOptions, ignoreData: ["data-unchecked"] }
    ))

  it.effect("search", () =>
    expectOverlayParity(
      (h) =>
        Menu(h, {
          opened: true,
          query: "",
          items: [{ value: "a", label: "Apple" }],
          children: (menu) => [
            MenuTarget(menu, h.button.children("Open")),
            // Mantine drops the focus placeholder once its search registers, in an effect: its
            // server HTML still has it, so this compares without `withSearch`.
            MenuDropdown(menu).children(MenuSearch(menu, { placeholder: "Search" }), MenuItem(menu, { value: "a" }).children("Apple"))
          ]
        }),
      m(
        MMenu,
        { opened: true, withinPortal: false },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(MMenu.Dropdown, null, m(MMenu.Search, { placeholder: "Search" }), m(MMenu.Item, null, "Apple"))
      ),
      // The kit's searchbox writes `type="text"`, its own ARIA and value.
      // The kit's filter input makes the popup `role="presentation"` and writes its own ARIA.
      { ...parityOptions, ignore: [...parityOptions.ignore, "value", "role"], ignoreData: ["data-highlighted"] }
    ))

  it.effect("a submenu's item", () =>
    expectOverlayParity(
      (h) =>
        Menu(h, {
          opened: true,
          items: [{ value: "share", label: "Share" }],
          children: (menu) => [
            MenuTarget(menu, h.button.children("Open")),
            MenuDropdown(menu).children(
              MenuSub(menu, {
                value: "share",
                opened: false,
                items: [{ value: "email", label: "Email" }],
                children: (sub) => [MenuSubItem(sub, {}).children("Share"), MenuSubDropdown(sub).children(MenuItem(sub, { value: "email" }).children("Email"))]
              })
            )
          ]
        }),
      m(
        MMenu,
        { opened: true, withinPortal: false },
        m(MMenu.Target, null, m("button", null, "Open")),
        m(
          MMenu.Dropdown,
          null,
          m(MMenu.Sub, null, m(MMenu.Sub.Target, null, m(MMenu.Sub.Item, null, "Share")), m(MMenu.Sub.Dropdown, null, m(MMenu.Item, null, "Email")))
        )
      ),
      parityOptions
    ))
})

const EditorMessage = UiSchema.TaggedEnum({
  RequestedOpenMenu: {},
  RequestedCloseMenu: {},
  PickedMenuItem: { value: Schema.String },
  ClickedSettings: {},
  ToggledWrap: { checked: Schema.Boolean },
  PickedTheme: { value: Schema.String },
  ChangedFeatures: { value: Schema.Array(Schema.String) },
  RequestedOpenShare: {},
  RequestedCloseShare: {}
})

const Editor = Html.component({
  name: "Editor",
  props: Schema.Struct({ trigger: Schema.optional(Schema.Literals(["click", "hover", "click-hover"])) }),
  model: Schema.Struct({
    opened: Schema.Boolean,
    share: Schema.Boolean,
    wrap: Schema.Boolean,
    theme: Schema.String,
    features: Schema.Array(Schema.String),
    log: Schema.Array(Schema.String)
  }),
  message: EditorMessage
}).make({
  init: () => ({ opened: false, share: false, wrap: false, theme: "light", features: [], log: [] }),
  update: ($, message) => {
    const logged = $.evolve({ log: (log) => [...log, message._tag] })
    return EditorMessage.match(message, {
      RequestedOpenMenu: () => logged.evolve({ opened: true }),
      RequestedCloseMenu: () => logged.evolve({ opened: false }),
      PickedMenuItem: ({ value }) => $.evolve({ log: (log) => [...log, `picked ${value}`] }),
      ClickedSettings: () => logged,
      ToggledWrap: ({ checked }) => logged.evolve({ wrap: checked }),
      PickedTheme: ({ value }) => logged.evolve({ theme: value }),
      ChangedFeatures: ({ value }) => logged.evolve({ features: value }),
      RequestedOpenShare: () => logged.evolve({ share: true }),
      RequestedCloseShare: () => logged.evolve({ share: false })
    })
  },
  view: (h, model) =>
    h.div(
      h.p(`log: ${model.log.join(",")}`),
      Menu(h, {
        opened: model.opened,
        trigger: h.props.trigger,
        onChange: (opened) => opened ? EditorMessage.RequestedOpenMenu() : EditorMessage.RequestedCloseMenu(),
        items: [
          { value: "settings", label: "Settings" },
          { value: "messages", label: "Messages" },
          { value: "wrap", label: "Wrap", checked: model.wrap },
          { value: "light", label: "Light", checked: model.theme === "light" },
          { value: "dark", label: "Dark", checked: model.theme === "dark" },
          { value: "spell", label: "Spelling", checked: model.features.includes("spell") },
          { value: "share", label: "Share" }
        ],
        onItemClick: (value) => EditorMessage.PickedMenuItem({ value }),
        children: (menu) => {
          const themes = MenuRadioGroup(menu, { value: model.theme, onChange: (value) => EditorMessage.PickedTheme({ value }) })
          const features = MenuCheckboxGroup(menu, { value: model.features, onChange: (value) => EditorMessage.ChangedFeatures({ value }) })
          return [
            MenuTarget(menu, h.button.attr("data-testid", "target").children("Actions")),
            MenuDropdown(menu).children(
              MenuItem(menu, { value: "settings", onClick: EditorMessage.ClickedSettings() }).children("Settings"),
              MenuItem(menu, { value: "messages" }).children("Messages"),
              MenuCheckboxItem(menu, { value: "wrap", onChange: (checked) => EditorMessage.ToggledWrap({ checked }) }).children("Wrap"),
              MenuRadioItem(themes, { value: "light" }).children("Light"),
              MenuRadioItem(themes, { value: "dark" }).children("Dark"),
              MenuCheckboxItem(features, { value: "spell" }).children("Spelling"),
              MenuSub(menu, {
                value: "share",
                opened: model.share,
                onChange: (opened) => opened ? EditorMessage.RequestedOpenShare() : EditorMessage.RequestedCloseShare(),
                items: [{ value: "email", label: "Email" }],
                onItemClick: (value) => EditorMessage.PickedMenuItem({ value }),
                children: (sub) => [
                  MenuSubItem(sub, {}).children("Share"),
                  MenuSubDropdown(sub).children(MenuItem(sub, { value: "email" }).children("Email"))
                ]
              })
            )
          ]
        }
      })
    )
})

describe("Menu behaviour", () => {
  it.effect("open, pick and close reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Editor, {})
      s.childEmit(KitMenu, MenuEvents.RequestedOpen({ reason: "trigger-press", triggerId: null }))
        .expect(Locator.testId("target")).toHaveAttributes({ "aria-expanded": "true", "data-expanded": "true" })
        .expectMount(TrackDropdownFocus({
          dropdownSelector: "[data-menu-dropdown]",
          closeOnEscape: true,
          autofocus: false,
          unfocusableSelector: "[data-menu-item]",
          returnSelector: "[data-menu-trigger]",
          returnFocus: true
        }))
        .childEmit(KitMenu, MenuEvents.Picked({ value: "messages" }))
        .childEmit(KitMenu, MenuEvents.Picked({ value: "settings" }))
        .childEmit(KitMenu, MenuEvents.Picked({ value: "wrap", checked: true }))
        .childEmit(KitMenu, MenuEvents.Picked({ value: "dark", checked: true }))
        .childEmit(KitMenu, MenuEvents.Picked({ value: "light", checked: true }))
        .childEmit(KitMenu, MenuEvents.Picked({ value: "spell", checked: true }))
        .childEmit(KitMenu, MenuEvents.RequestedClose({ reason: "item-press" }))
        .expect(Locator.text("log: RequestedOpenMenu,picked messages,ClickedSettings,ToggledWrap,PickedTheme,PickedTheme,ChangedFeatures,RequestedCloseMenu")).toExist()
    }))

  it.effect("hover trigger: presses on the target don't toggle", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Editor, { trigger: "hover" })
      s.childEmit(KitMenu, MenuEvents.RequestedOpen({ reason: "trigger-press", triggerId: null }))
        .expect(Locator.text("log: ")).toExist()
        .childEmit(KitMenu, MenuEvents.RequestedOpen({ reason: "trigger-hover", triggerId: null }))
        .expect(Locator.text("log: RequestedOpenMenu")).toExist()
        .expectMount(TrackDropdownFocus({
          dropdownSelector: "[data-menu-dropdown]",
          closeOnEscape: true,
          autofocus: false,
          unfocusableSelector: "[data-menu-item]",
          returnSelector: "[data-menu-trigger]",
          returnFocus: true
        }))
    }))

  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("clicking the target opens, clicking an item picks it and closes, with the exit transition", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Editor, {})
        yield* play.click(Locator.testId("target"))
        yield* play.expect(Locator.testId("target")).toHaveAttributes({ "aria-expanded": "true" })
        yield* paint
        yield* TestClock.adjust("150 millis")
        yield* play.click(Locator.text("Messages"))
        yield* play.expect(Locator.text("log: RequestedOpenMenu,picked messages,RequestedCloseMenu")).toExist()
        yield* paint
        yield* play.expect(Locator.className("mantine-Menu-dropdown")).toHaveAttributes({ style: /opacity:0/ })
        yield* TestClock.adjust("150 millis")
        yield* play.expect(Locator.className("mantine-Menu-dropdown")).toHaveCount(0)
      }))

    it.effect("a checkbox item toggles and keeps the menu open", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Editor, {})
        yield* play.click(Locator.testId("target"))
        yield* play.click(Locator.text("Wrap"))
        yield* play.expect(Locator.text("log: RequestedOpenMenu,ToggledWrap")).toExist()
        yield* play.expect(Locator.attr("role", "menuitemcheckbox")).toHaveCount(2)
        yield* play.expect(Locator.and(Locator.attr("role", "menuitemcheckbox"), Locator.attr("data-checked"))).toHaveCount(1)
      }))

    it.effect("the submenu opens when its item is hovered; picking in it closes every menu", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Editor, {})
        yield* play.click(Locator.testId("target"))
        // Mantine's submenu opens on hover (openDelay 0), not on a click of its item.
        yield* play.fire(Locator.attr("data-sub-menu-item"), "pointerenter", { pointerType: "mouse", x: 0, y: 0 })
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.text("log: RequestedOpenMenu,RequestedOpenShare")).toExist()
        yield* play.click(Locator.text("Email"))
        yield* play.expect(Locator.text("Email")).toBeAbsent()
        const log = (play.root.model() as { readonly log: ReadonlyArray<string> }).log
        // The kit closes the whole tree, root first, then reports the pick.
        assert.deepStrictEqual(log.slice(0, 2), ["RequestedOpenMenu", "RequestedOpenShare"])
        assert.sameMembers(log.slice(2), ["RequestedCloseMenu", "picked email", "RequestedCloseShare"])
      }))
  })
})

const ContextMessage = UiSchema.TaggedEnum({ RequestedOpenContext: {}, RequestedCloseContext: {} })

const Context = Html.component({
  name: "Context",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: ContextMessage
}).make({
  init: () => ({ opened: false }),
  update: {
    RequestedOpenContext: ($) => $.evolve({ opened: true }),
    RequestedCloseContext: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => opened ? ContextMessage.RequestedOpenContext() : ContextMessage.RequestedCloseContext(),
      items: [{ value: "copy", label: "Copy" }],
      children: (menu) => [
        // The target keeps its own style (a Paper's padding…), with the touch styles after it.
        MenuContextMenu(menu, h.div.attr("data-testid", "area").style({ padding: "32px" }).children("Right click")),
        MenuDropdown(menu).children(MenuItem(menu, { value: "copy" }).children("Copy"))
      ]
    })
})

describe("MenuContextMenu", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("a right click opens the menu", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Context, {})
        yield* play.expect(Locator.testId("area")).toHaveAttributes({ style: /^padding:32px;.*user-select:none/ })
        yield* play.fire(Locator.testId("area"), "contextmenu", { x: 10, y: 10, button: 2, pointerType: "mouse" })
        yield* play.expect(Locator.testId("area")).toHaveAttributes({ "data-expanded": "true" })
        assert.isTrue(true)
      }))
  })
})
