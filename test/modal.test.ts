// @vitest-environment happy-dom
import { Modal as MModal } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Dialog, DialogEvents } from "@effect/ui-kit"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  ModalRoot,
  ModalStack,
  ModalTitle
} from "../src/components/Modal.ts"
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

// Mantine with `withinPortal: false` renders RemoveScroll's bare `<div>` around the root.
const bare = (node: NormalNode) => node.tag === "div" && Object.keys(node.attrs).length === 0
const noop = () => {}
const base = { onClose: noop, withinPortal: false }
const options = { unwrapMantine: bare, tags: { section: "div" } }

const port = (props: Record<string, unknown>, opened = true) => (h: Html.H<never>) =>
  Modal(h, { ...(props as any), opened, children: "Body" })
const mantine = (props: Record<string, unknown>, opened = true) => m(MModal, { ...base, ...props, opened }, "Body")

describe("Modal parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default with title", { title: "Settings" }],
    ["no title", {}],
    ["no close button, no overlay", { title: "T", withCloseButton: false, withOverlay: false }],
    ["size, radius, centered", { title: "T", size: "lg", radius: "md", centered: true }],
    ["full screen", { title: "T", fullScreen: true }],
    ["offsets, zIndex, shadow, padding", { title: "T", yOffset: 40, xOffset: "2vw", zIndex: 500, shadow: "xl", padding: "lg" }],
    ["overlay props", { title: "T", overlayProps: { backgroundOpacity: 0.55, blur: 3 } }],
    ["numeric size and style props", { title: "T", size: 300, className: "mine", mt: "md" }],
    ["transition", { title: "T", transitionProps: { transition: "slide-up", duration: 400, timingFunction: "linear" } }],
    ["transition without a name (pop)", { title: "T", transitionProps: { duration: 120 } }],
    ["styles api", { title: "T", classNames: { content: "c", body: "b" }, styles: { header: { color: "red" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectOverlayParity(port(props), mantine(props), options))
    it.effect(`${name}: content and overlay styles`, () =>
      Effect.gen(function*() {
        yield* expectStyleParity(port(props), mantine(props), "mantine-Modal-content")
        // The kit's backdrop part adds `user-select: none`.
        yield* expectStyleParity(port(props), mantine(props), "mantine-Modal-overlay", ["user-select", "-webkit-user-select"])
      }))
  }

  it.effect("compound parts", () =>
    expectOverlayParity(
      (h) =>
        ModalRoot(h, {
          opened: true,
          size: "sm",
          children: (modal) => [
            ModalOverlay(modal),
            ModalContent(modal).children(
              ModalHeader(modal).children(ModalTitle(modal).children("Title"), ModalCloseButton(modal)),
              ModalBody(modal).children("Body")
            )
          ]
        }),
      m(
        MModal.Root,
        { ...base, opened: true, size: "sm" },
        m(MModal.Overlay),
        m(
          MModal.Content,
          null,
          m(MModal.Header, null, m(MModal.Title, null, "Title"), m(MModal.CloseButton)),
          m(MModal.Body, null, "Body")
        )
      ),
      options
    ))

  it.effect("closed: Mantine's empty root", () => expectOverlayParity(port({ title: "T" }, false), mantine({ title: "T" }, false), options))

  it.effect("closed with keepMounted: content and overlay hidden", () =>
    Effect.gen(function*() {
      const props = { title: "T", keepMounted: true, keepMountedMode: "display-none" }
      yield* expectOverlayParity(port(props, false), mantine(props, false), options)
      yield* expectStyleParity(port(props, false), mantine(props, false), "mantine-Modal-content")
    }))

  it.effect("scrollAreaComponent wraps the content's children", () =>
    Effect.map(
      renderEffect((h) =>
        Modal(h, {
          opened: true,
          title: "T",
          scrollAreaComponent: ({ children, style }) => h.div.attr("data-testid", "scroll").style(style).children(children),
          children: "Body"
        })
      ),
      (html) => {
        assert.match(html, /data-testid="scroll" style="max-height:calc\(100dvh - \(5dvh \* 2\)\)"/)
        assert.match(html, /data-offset-scrollbars/)
      }
    ))
})

describe("Modal ids and ARIA", () => {
  it.effect("the dialog is labelled by its title and described by its body", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, {})
      s.expect(Locator.className("mantine-Modal-content")).toHaveAttributes({
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "settings-title",
        "aria-describedby": "settings-body"
      })
        .expect(Locator.className("mantine-Modal-title")).toHaveAttributes({ id: "settings-title" })
    }))
})

// The caller owns `opened`; every close request comes back as `onClose`.
const SettingsMessage = UiSchema.TaggedEnum({
  RequestedCloseSettings: {},
  ClickedOpen: {},
  EnteredSettings: {},
  ExitedSettings: {}
})

const Settings = Html.component({
  name: "Settings",
  props: Schema.Struct({ closeOnEscape: Schema.optional(Schema.Boolean), closeOnClickOutside: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ opened: Schema.Boolean, log: Schema.Array(Schema.String) }),
  message: SettingsMessage
}).make({
  init: () => ({ opened: true, log: [] }),
  update: ($, message) => {
    const logged = $.evolve({ log: (log) => [...log, message._tag] })
    return message._tag === "RequestedCloseSettings"
      ? logged.evolve({ opened: false })
      : message._tag === "ClickedOpen"
      ? logged.evolve({ opened: true })
      : logged
  },
  view: (h, model) =>
    h.div(
      h.p(`log: ${model.log.join(",")}`),
      h.button.attr("data-testid", "open").on("click", SettingsMessage.ClickedOpen()).children("Open"),
      Modal(h, {
        id: "settings",
        opened: model.opened,
        onClose: SettingsMessage.RequestedCloseSettings(),
        onEnterTransitionEnd: SettingsMessage.EnteredSettings(),
        onExitTransitionEnd: SettingsMessage.ExitedSettings(),
        closeOnEscape: h.props.closeOnEscape,
        closeOnClickOutside: h.props.closeOnClickOutside,
        title: "Settings",
        children: "Body"
      })
    )
})

describe("Modal behaviour", () => {
  it.effect("Escape asks to close", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, {})
      s.expect(Locator.className("mantine-Modal-content")).toExist()
        .childEmit(Dialog, DialogEvents.RequestedClose({ reason: "escape-key" }))
        .expect(Locator.text("log: RequestedCloseSettings")).toExist()
    }))

  it.effect("closeOnEscape: false ignores Escape; closeOnClickOutside: false ignores outside presses; the close button still closes", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, { closeOnEscape: false, closeOnClickOutside: false })
      s.childEmit(Dialog, DialogEvents.RequestedClose({ reason: "escape-key" }))
        .childEmit(Dialog, DialogEvents.RequestedClose({ reason: "outside-press" }))
        .expect(Locator.text("log: ")).toExist()
        .childEmit(Dialog, DialogEvents.RequestedClose({ reason: "close-press" }))
        .expect(Locator.text("log: RequestedCloseSettings")).toExist()
    }))

  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the close button closes; content and overlay animate out, then the root is empty", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Settings, {})
        yield* play.click(Locator.className("mantine-Modal-close"))
        yield* play.expect(Locator.text("log: RequestedCloseSettings")).toExist()
        yield* paint
        // Mid-exit: Mantine's `fade-down` out styles.
        yield* play.expect(Locator.className("mantine-Modal-content")).toHaveAttributes({ style: /opacity:0/ })
        yield* play.expect(Locator.className("mantine-Modal-overlay")).toHaveAttributes({ style: /opacity:0/ })
        yield* TestClock.adjust("200 millis")
        yield* play.expect(Locator.className("mantine-Modal-content")).toBeAbsent()
        yield* play.expect(Locator.className("mantine-Modal-overlay")).toBeAbsent()
        yield* play.expect(Locator.className("mantine-Modal-root")).toExist()
        yield* play.expect(Locator.text("log: RequestedCloseSettings,ExitedSettings")).toExist()
        // Opening again runs the enter transition.
        yield* play.click(Locator.testId("open"))
        yield* paint
        yield* TestClock.adjust("200 millis")
        yield* play.expect(Locator.className("mantine-Modal-content")).toHaveAttributes({ style: /opacity:1/ })
        yield* play.expect(Locator.text("log: RequestedCloseSettings,ExitedSettings,ClickedOpen,EnteredSettings")).toExist()
      }))
  })
})

const StackMessage = UiSchema.TaggedEnum({
  ClickedOpenSecond: {},
  RequestedCloseFirst: {},
  RequestedCloseSecond: {}
})

const Stacked = Html.component({
  name: "Stacked",
  model: Schema.Struct({ first: Schema.Boolean, second: Schema.Boolean }),
  message: StackMessage
}).make({
  init: () => ({ first: true, second: false }),
  update: {
    ClickedOpenSecond: ($) => $.evolve({ second: true }),
    RequestedCloseFirst: ($) => $.evolve({ first: false }),
    RequestedCloseSecond: ($) => $.evolve({ second: false })
  },
  view: (h, model) =>
    ModalStack(h, {
      children: [
        Modal(h, {
          key: "first",
          stackId: "first",
          opened: model.first,
          onClose: StackMessage.RequestedCloseFirst(),
          title: "First",
          children: h.button.attr("data-testid", "next").on("click", StackMessage.ClickedOpenSecond()).children("Next")
        }),
        Modal(h, {
          key: "second",
          stackId: "second",
          opened: model.second,
          onClose: StackMessage.RequestedCloseSecond(),
          title: "Second",
          children: "Second body"
        })
      ]
    })
})

describe("ModalStack", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the last opened modal is current: the others hide and lose their overlay; z-indexes follow the order", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Stacked, {})
        yield* paint
        yield* play.expect(Locator.className("mantine-Modal-root")).toHaveCount(2)
        yield* play.expect(Locator.className("mantine-Modal-overlay")).toHaveCount(1)
        yield* play.click(Locator.testId("next"))
        yield* paint
        yield* play.expect(Locator.and(Locator.className("mantine-Modal-content"), Locator.attr("data-hidden"))).toHaveCount(1)
        const roots = Locator.className("mantine-Modal-root")
        yield* play.expect(Locator.and(roots, Locator.attr("style", /--mb-z-index:calc\(200 \+ 0 \+ 1\)/))).toExist()
        yield* play.expect(Locator.and(roots, Locator.attr("style", /--mb-z-index:calc\(200 \+ 1 \+ 1\)/))).toExist()
        // The overlays switch without a transition (duration 0 in a stack).
        yield* play.expect(Locator.className("mantine-Modal-overlay")).toHaveCount(1)
        yield* play.expect(Locator.text("Second body")).toExist()
      }))
  })
})
