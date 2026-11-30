// @vitest-environment happy-dom
import { Menu as MMenu, Menubar as MMenubar } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { MenuItem } from "../src/components/Menu.ts"
import { Menubar, MenubarDropdown, MenubarMenu, MenubarTarget } from "../src/components/Menubar.ts"
import type { NormalNode } from "./parity.ts"
import { m, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"
import { expectOverlayParity, KIT_VARS } from "./overlayParity.ts"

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
  tags: (node: NormalNode) => (node.attrs.role === "menuitem" && node.tag === "button" &&
      !((node.attrs.class as ReadonlyArray<string> | undefined) ?? []).includes("mantine-Menubar-target")
    ? "div"
    : undefined),
  // Kit-owned: the roving tabindex, `type`, item values, the target's/dropdown's ids.
  ignore: ["tabindex", "type", "disabled", "data-menu-item", "data-menubar-id", "data-menubar-dropdown"],
  ignoreData: ["data-has-submenu-open", "data-modal", "data-menubar-trigger"]
}

const file = [{ value: "new", label: "New" }, { value: "open", label: "Open" }]
const edit = [{ value: "undo", label: "Undo" }]

const port = (openIndex: number | null) => (h: Html.H<never>) =>
  Menubar(h, {
    openIndex,
    children: (menubar) => [
      MenubarMenu(menubar, {
        index: 0,
        items: file,
        children: (menu) => [
          MenubarTarget(menu, h.button.children("File")),
          MenubarDropdown(menu).children(MenuItem(menu, { value: "new" }).children("New"), MenuItem(menu, { value: "open" }).children("Open"))
        ]
      }),
      MenubarMenu(menubar, {
        index: 1,
        items: edit,
        children: (menu) => [MenubarTarget(menu, h.button.children("Edit")), MenubarDropdown(menu).children(MenuItem(menu, { value: "undo" }).children("Undo"))]
      })
    ]
  })

const mantine = (openIndex: number | null) =>
  m(
    MMenubar,
    { openIndex },
    m(
      MMenubar.Menu,
      { withinPortal: false },
      m(MMenubar.Target, null, "File"),
      m(MMenubar.Dropdown, null, m(MMenu.Item, null, "New"), m(MMenu.Item, null, "Open"))
    ),
    m(MMenubar.Menu, { withinPortal: false }, m(MMenubar.Target, null, "Edit"), m(MMenubar.Dropdown, null, m(MMenu.Item, null, "Undo")))
  )

describe("Menubar parity", () => {
  it.effect("closed", () => expectOverlayParity(port(null), mantine(null), parityOptions))
  // Mantine finds a menu's index in a layout effect, so its server HTML never shows a menu
  // open: the open state is compared with the Menu it renders.
  it.effect("the first menu open", () =>
    Effect.gen(function*() {
      const mantineMenu = m(
        MMenu,
        { opened: true, withinPortal: false, position: "bottom-start" },
        m(MMenu.Target, null, m("button", null, "File")),
        m(MMenu.Dropdown, null, m(MMenu.Item, null, "New"), m(MMenu.Item, null, "Open"))
      )
      yield* expectStyleParity(port(0), mantineMenu, "mantine-Menu-dropdown")
      const html = yield* renderEffect(port(0))
      assert.match(html, /data-menubar-dropdown="[^"]+"/)
      assert.match(html, /mantine-Menubar-target[^>]*data-mantine-stop-propagation="true"/)
      assert.match(html, /mantine-Menubar-target[^>]*data-expanded="true"/)
    }))
  it.effect("the root and the targets", () =>
    Effect.map(renderEffect(port(null)), (html) => {
      assert.match(html, /class="m_de2654db mantine-Menubar-root"[^>]*role="menubar"/)
      assert.match(html, /aria-orientation="horizontal"/)
      assert.match(html, /data-menubar=/)
      assert.match(html, /mantine-Menubar-target[^"]*"[^>]*data-menubar-target/)
    }))
})

const AppMessage = UiSchema.TaggedEnum({ ChangedOpenMenu: { index: Schema.NullOr(Schema.Number) } })

const App = Html.component({
  name: "App",
  props: Schema.Struct({ trigger: Schema.optional(Schema.Literals(["click", "hover"])) }),
  model: Schema.Struct({ open: Schema.NullOr(Schema.Number) }),
  message: AppMessage
}).make({
  init: () => ({ open: null }),
  update: { ChangedOpenMenu: ($, { index }) => $.evolve({ open: index }) },
  view: (h, model) =>
    h.div(
      h.p(`open: ${model.open}`),
      Menubar(h, {
        openIndex: model.open,
        trigger: h.props.trigger,
        onOpenChange: (index) => AppMessage.ChangedOpenMenu({ index }),
        children: (menubar) => [
          MenubarMenu(menubar, {
            index: 0,
            items: file,
            children: (menu) => [
              MenubarTarget(menu, h.button.attr("data-testid", "file").children("File")),
              MenubarDropdown(menu).children(MenuItem(menu, { value: "new" }).children("New"))
            ]
          }),
          MenubarMenu(menubar, {
            index: 1,
            items: edit,
            children: (menu) => [
              MenubarTarget(menu, h.button.attr("data-testid", "edit").children("Edit")),
              MenubarDropdown(menu).children(MenuItem(menu, { value: "undo" }).children("Undo"))
            ]
          })
        ]
      })
    )
})

describe("Menubar behaviour", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("a press opens a menu, another target's press switches without a transition, a second press closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        yield* play.click(Locator.testId("file"))
        yield* play.expect(Locator.text("open: 0")).toExist()
        yield* play.expect(Locator.testId("file")).toHaveAttributes({ "data-expanded": "true", "data-mantine-stop-propagation": "true" })
        yield* paint
        yield* play.click(Locator.testId("edit"))
        yield* play.expect(Locator.text("open: 1")).toExist()
        // Moving between menus is instant.
        yield* play.expect(Locator.text("Undo")).toExist()
        yield* play.click(Locator.testId("edit"))
        yield* play.expect(Locator.text("open: null")).toExist()
        yield* paint
        yield* TestClock.adjust("150 millis")
        yield* play.expect(Locator.text("Undo")).toBeAbsent()
      }))

    it.effect("hover trigger: hovering opens, leaving closes after 120ms", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, { trigger: "hover" })
        yield* play.fire(Locator.testId("edit"), "pointerenter", { pointerType: "mouse", x: 0, y: 0 })
        yield* play.expect(Locator.text("open: 1")).toExist()
        yield* play.fire(Locator.testId("edit"), "pointerleave", { pointerType: "mouse", x: 0, y: 0 })
        yield* TestClock.adjust("119 millis")
        yield* play.expect(Locator.text("open: 1")).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.text("open: null")).toExist()
      }))
  })
})
