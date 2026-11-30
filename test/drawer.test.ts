// @vitest-environment happy-dom
import { Drawer as MDrawer } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Dialog, DialogEvents } from "@effect/ui-kit"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  DrawerRoot,
  DrawerStack,
  DrawerTitle
} from "../src/components/Drawer.ts"
import type { NormalNode } from "./parity.ts"
import { m, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"
import { expectOverlayParity, KIT_VARS } from "./overlayParity.ts"

// ---------------------------------------------------------------------------
// Local helpers (shared overlay helpers live in each overlay test file)
// ---------------------------------------------------------------------------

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
  drop: ReadonlyArray<string> = []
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

const bare = (node: NormalNode) => node.tag === "div" && Object.keys(node.attrs).length === 0
const base = { onClose: () => {}, withinPortal: false }
const options = { unwrapMantine: bare, tags: { section: "div" } }

const port = (props: Record<string, unknown>, opened = true) => (h: Html.H<never>) =>
  Drawer(h, { ...(props as any), opened, children: "Body" })
const mantine = (props: Record<string, unknown>, opened = true) => m(MDrawer, { ...base, ...props, opened }, "Body")

describe("Drawer parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default with title", { title: "Navigation" }],
    ["right, size, radius", { title: "T", position: "right", size: "xl", radius: "md" }],
    ["top with offset", { title: "T", position: "top", offset: 8, size: 200 }],
    ["bottom, no header, no overlay", { position: "bottom", withCloseButton: false, withOverlay: false }],
    ["overlay props, zIndex", { title: "T", zIndex: 1000, overlayProps: { color: "#fff", backgroundOpacity: 0.3 } }],
    ["transition override", { title: "T", position: "right", transitionProps: { duration: 500, timingFunction: "linear" } }],
    ["named transition", { title: "T", transitionProps: { transition: "fade", duration: 100 } }],
    ["padding, shadow, style props", { title: "T", padding: "xl", shadow: "lg", className: "mine", p: "md" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectOverlayParity(port(props), mantine(props), options))
    it.effect(`${name}: content and overlay styles`, () =>
      Effect.gen(function*() {
        yield* expectStyleParity(port(props), mantine(props), "mantine-Drawer-content")
        yield* expectStyleParity(port(props), mantine(props), "mantine-Drawer-overlay", ["user-select", "-webkit-user-select"])
      }))
  }

  it.effect("compound parts", () =>
    expectOverlayParity(
      (h) =>
        DrawerRoot(h, {
          opened: true,
          position: "right",
          children: (drawer) => [
            DrawerOverlay(drawer),
            DrawerContent(drawer).children(
              DrawerHeader(drawer).children(DrawerTitle(drawer).children("Title"), DrawerCloseButton(drawer)),
              DrawerBody(drawer).children("Body")
            )
          ]
        }),
      m(
        MDrawer.Root,
        { ...base, opened: true, position: "right" },
        m(MDrawer.Overlay),
        m(
          MDrawer.Content,
          null,
          m(MDrawer.Header, null, m(MDrawer.Title, null, "Title"), m(MDrawer.CloseButton)),
          m(MDrawer.Body, null, "Body")
        )
      ),
      options
    ))

  it.effect("closed: Mantine's empty root", () => expectOverlayParity(port({ title: "T" }, false), mantine({ title: "T" }, false), options))

  it.effect("each side slides in from its edge", () =>
    Effect.forEach(["left", "right", "top", "bottom"] as const, (position) =>
      expectStyleParity(port({ position }), mantine({ position }), "mantine-Drawer-content")))

  it.effect("scrollAreaComponent gets Mantine's height", () =>
    Effect.map(
      renderEffect((h) =>
        Drawer(h, {
          opened: true,
          scrollAreaComponent: ({ children, style }) => h.div.attr("data-testid", "scroll").style(style).children(children),
          children: "Body"
        })
      ),
      (html) => assert.match(html, /data-testid="scroll" style="height:calc\(100vh - var\(--drawer-offset\) \* 2\)"/)
    ))
})

const NavMessage = UiSchema.TaggedEnum({ RequestedCloseNav: {}, ExitedNav: {} })

const Nav = Html.component({
  name: "Nav",
  model: Schema.Struct({ opened: Schema.Boolean, exited: Schema.Boolean }),
  message: NavMessage
}).make({
  init: () => ({ opened: true, exited: false }),
  update: {
    RequestedCloseNav: ($) => $.evolve({ opened: false }),
    ExitedNav: ($) => $.evolve({ exited: true })
  },
  view: (h, model) =>
    h.div(
      model.exited && h.p("exited"),
      Drawer(h, {
        opened: model.opened,
        position: "right",
        onClose: NavMessage.RequestedCloseNav(),
        onExitTransitionEnd: NavMessage.ExitedNav(),
        title: "Navigation",
        children: "Links"
      })
    )
})

describe("Drawer behaviour", () => {
  it.effect("an outside press asks to close", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Nav, {})
      s.childEmit(Dialog, DialogEvents.RequestedClose({ reason: "outside-press" }))
        .expect(Locator.className("mantine-Drawer-root")).toExist()
    }))

  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the close button closes; the drawer slides out (250ms), then its content is gone", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Nav, {})
        yield* play.click(Locator.className("mantine-Drawer-close"))
        yield* paint
        yield* play.expect(Locator.className("mantine-Drawer-content")).toHaveAttributes({ style: /translateX\(100%\)/ })
        yield* TestClock.adjust("249 millis")
        yield* play.expect(Locator.className("mantine-Drawer-content")).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.className("mantine-Drawer-content")).toBeAbsent()
        yield* play.expect(Locator.text("exited")).toExist()
      }))
  })
})

const StackMessage = UiSchema.TaggedEnum({ ClickedNext: {}, RequestedCloseFirst: {}, RequestedCloseSecond: {} })

const Stacked = Html.component({
  name: "Stacked",
  model: Schema.Struct({ first: Schema.Boolean, second: Schema.Boolean }),
  message: StackMessage
}).make({
  init: () => ({ first: true, second: false }),
  update: {
    ClickedNext: ($) => $.evolve({ second: true }),
    RequestedCloseFirst: ($) => $.evolve({ first: false }),
    RequestedCloseSecond: ($) => $.evolve({ second: false })
  },
  view: (h, model) =>
    DrawerStack(h, {
      children: [
        Drawer(h, {
          key: "first",
          stackId: "first",
          opened: model.first,
          onClose: StackMessage.RequestedCloseFirst(),
          children: h.button.attr("data-testid", "next").on("click", StackMessage.ClickedNext()).children("Next")
        }),
        Drawer(h, {
          key: "second",
          stackId: "second",
          position: "right",
          opened: model.second,
          onClose: StackMessage.RequestedCloseSecond(),
          children: "Second"
        })
      ]
    })
})

describe("DrawerStack", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the newest drawer is current; the first one is hidden", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Stacked, {})
        yield* play.click(Locator.testId("next"))
        yield* paint
        yield* play.expect(Locator.and(Locator.className("mantine-Drawer-content"), Locator.attr("data-hidden"))).toHaveCount(1)
        yield* play.expect(Locator.className("mantine-Drawer-overlay")).toHaveCount(1)
      }))
  })
})
