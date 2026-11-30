// @vitest-environment happy-dom
import { Menu as MMenu } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Menu as KitMenu, MenuEvents } from "@effect/ui-kit"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Menu, MenuDivider, MenuDropdown, MenuItem, MenuLabel, MenuTarget } from "../src/components/Menu.ts"
import type { NormalNode } from "./parity.ts"
import { m } from "./parity.ts"
import { expectOverlayParity } from "./overlayParity.ts"

const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined) &&
  node.attrs["data-autofocus"] === undefined

const items = [
  { value: "settings", label: "Settings" },
  { value: "messages", label: "Messages" },
  { value: "delete", label: "Delete", disabled: true }
]

const base = { opened: true, withinPortal: false, transitionProps: { duration: 0 } }

describe("Menu parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["radius, shadow, width, top-end", { radius: "md", shadow: "lg", width: 200, position: "top-end" }],
    ["with arrow", { withArrow: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) =>
          Menu(h, {
            ...(props as any),
            opened: true,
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
          }),
        m(
          MMenu,
          { ...base, ...props },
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
        ),
        {
          unwrap: kitWrapper,
          // Declared: items are kit `<div role="menuitem">`s (Mantine: `<button>`), whose
          // `data-menu-item` holds the value, `tabindex` is the kit's roving one, and a
          // disabled one has `aria-disabled` + `data-disabled` instead of `disabled`.
          tags: (node) => node.attrs.role === "menuitem" ? "div" : undefined,
          ignore: ["tabindex", "type", "disabled", "data-menu-item", "data-expanded"]
        }
      ))
  }
})

const EditorMessage = UiSchema.TaggedEnum({
  RequestedOpenMenu: {},
  RequestedCloseMenu: {},
  PickedMenuItem: { value: Schema.String }
})

const Editor = Html.component({
  name: "Editor",
  model: Schema.Struct({ opened: Schema.Boolean, picked: Schema.String }),
  message: EditorMessage
}).make({
  init: () => ({ opened: false, picked: "" }),
  update: {
    RequestedOpenMenu: ($) => $.evolve({ opened: true }),
    RequestedCloseMenu: ($) => $.evolve({ opened: false }),
    PickedMenuItem: ($, { value }) => $.evolve({ picked: value })
  },
  view: (h, model) =>
    h.div(
      h.p(`picked: ${model.picked}`),
      Menu(h, {
        opened: model.opened,
        onOpen: EditorMessage.RequestedOpenMenu(),
        onClose: EditorMessage.RequestedCloseMenu(),
        items,
        onItemClick: (value) => EditorMessage.PickedMenuItem({ value }),
        children: (menu) => [
          MenuTarget(menu, h.button.children("Actions")),
          MenuDropdown(menu).children(
            MenuItem(menu, { value: "settings" }).children("Settings"),
            MenuItem(menu, { value: "messages" }).children("Messages"),
            MenuItem(menu, { value: "delete" }).children("Delete")
          )
        ]
      })
    )
})

describe("Menu behaviour", () => {
  it.effect("open, pick and close reach the caller", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Editor, {})
      s.childEmit(KitMenu, MenuEvents.RequestedOpen({ reason: "trigger-press", triggerId: null }))
        .expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "true", "data-expanded": "true" })
        .childEmit(KitMenu, MenuEvents.Picked({ value: "messages" }))
        .childEmit(KitMenu, MenuEvents.RequestedClose({ reason: "item-press" }))
        .expect(Locator.text("picked: messages")).toExist()
        .expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "false" })
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("clicking the target opens, clicking an item picks it and closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Editor, {})
        yield* play.click(Locator.text("Actions"))
        yield* play.expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "true" })
        yield* play.click(Locator.text("Settings"))
        yield* play.expect(Locator.text("picked: settings")).toExist()
        yield* play.expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "false" })
      }))
  })
})
