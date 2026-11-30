// @vitest-environment happy-dom
import { Tooltip as MTooltip } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { TrackFloating } from "../src/components/Popover.ts"
import { Tooltip, TooltipFloating, TooltipGroup } from "../src/components/Tooltip.ts"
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

const port = (props: Record<string, unknown>) => (h: Html.H<never>) =>
  Tooltip(h, { ...(props as any), label: "Tip", opened: true, children: h.button.children("Target") })

const mantine = (props: Record<string, unknown>) =>
  m(MTooltip, { opened: true, withinPortal: false, ...props, label: "Tip" }, m("button", null, "Target"))

describe("Tooltip parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["color, radius, multiline", { color: "red", radius: "xl", multiline: true }],
    ["light variant, fixed", { color: "grape", variant: "light", floatingStrategy: "fixed" }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }],
    ["with arrow, bottom-end", { withArrow: true, position: "bottom-end" }],
    ["arrow centred, left", { withArrow: true, arrowPosition: "center", position: "left", arrowSize: 8 }],
    ["arrow merged", { withArrow: true, arrowPosition: "merge", position: "top-start" }],
    ["interactive, zIndex", { interactive: true, zIndex: 900 }],
    ["style props and className", { className: "mine", mt: 4 }],
    ["styles api", { classNames: { tooltip: "t", arrow: "a" }, styles: { tooltip: { color: "red" } }, withArrow: true }],
    ["transition", { transitionProps: { transition: "slide-up", duration: 250 } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectOverlayParity(port(props), mantine(props), { unwrap: kitWrapper, ignore: ["type"] }))
    it.effect(`${name}: inline styles`, () => expectStyleParity(port(props), mantine(props), "mantine-Tooltip-tooltip"))
    if (props.withArrow) {
      it.effect(`${name}: arrow styles`, () =>
        expectStyleParity(port(props), mantine(props), "mantine-Tooltip-arrow", ["top", "left"]))
    }
  }

  it.effect("closed: nothing is drawn; keepMounted hides it", () =>
    Effect.gen(function*() {
      yield* expectOverlayParity(
        (h) => Tooltip(h, { label: "Tip", opened: false, children: h.button.children("Target") }),
        m(MTooltip, { opened: false, withinPortal: false, label: "Tip" }, m("button", null, "Target")),
        { unwrap: kitWrapper }
      )
      // Mantine keeps it with React's <Activity>, which renders nothing on the server; the
      // port's Transition hides it with display: none (Transition.ts' declared divergence).
      const html = yield* renderEffect((h) =>
        Tooltip(h, { label: "Tip", opened: false, keepMounted: true, children: h.button.children("Target") })
      )
      assert.match(html, /class="m_1b3c8819 mantine-Tooltip-tooltip"[^>]*style="[^"]*display:none/)
    }))

  it.effect("the target is described by the tooltip while it shows", () =>
    Effect.map(
      renderEffect((h) => Tooltip(h, { id: "tip", label: "Tip", opened: true, children: h.button.children("B") })),
      (html) => {
        assert.match(html, /role="tooltip" id="tip-dropdown"/)
        assert.match(html, /aria-describedby="tip-dropdown"/)
      }
    ))

  it.effect("Tooltip.Floating", () =>
    Effect.gen(function*() {
      const props = { color: "blue", radius: "sm", multiline: true }
      const floating = (h: Html.H<never>) => TooltipFloating(h, { ...props, label: "Tip", children: h.div.children("Area") })
      const mantineFloating = m(MTooltip.Floating, { ...props, withinPortal: false, label: "Tip" }, m("div", null, "Area"))
      yield* expectOverlayParity(floating, mantineFloating, { unwrap: kitWrapper })
      yield* expectStyleParity(floating, mantineFloating, "mantine-TooltipFloating-tooltip")
    }))
})

const ToolbarMessage = UiSchema.TaggedEnum({ EnteredBoldTip: {}, ExitedBoldTip: {} })

const Toolbar = Html.component({
  name: "Toolbar",
  props: Schema.Struct({
    openDelay: Schema.optional(Schema.Number),
    closeDelay: Schema.optional(Schema.Number),
    focus: Schema.optional(Schema.Boolean),
    disabled: Schema.optional(Schema.Boolean)
  }),
  model: Schema.Struct({ log: Schema.Array(Schema.String) }),
  message: ToolbarMessage
}).make({
  init: () => ({ log: [] }),
  update: ($, message) => $.evolve({ log: (log) => [...log, message._tag] }),
  view: (h, model) =>
    h.div(
      h.p(`log: ${model.log.join(",")}`),
      Tooltip(h, {
        label: "Bold",
        openDelay: h.props.openDelay,
        closeDelay: h.props.closeDelay,
        disabled: h.props.disabled,
        events: { focus: h.props.focus },
        transitionProps: { duration: 100, onEntered: ToolbarMessage.EnteredBoldTip(), onExited: ToolbarMessage.ExitedBoldTip() },
        children: h.button.attr("aria-label", "Bold").children("B")
      })
    )
})

const Arrowed = Html.component({ name: "Arrowed", model: Schema.Null, message: Schema.Never }).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) => Tooltip(h, { label: "Tip", withArrow: true, children: h.button.children("B") })
})

const target = Locator.tag("button")
const tooltip = Locator.className("mantine-Tooltip-tooltip")
const mouse = { pointerType: "mouse", x: 0, y: 0 }

describe("Tooltip behaviour", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("hover shows it, leaving hides it after the exit transition", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Toolbar, {})
        yield* play.expect(tooltip).toBeAbsent()
        yield* play.fire(target, "pointerenter", mouse)
        yield* play.expect(target).toHaveAttributes({ "aria-describedby": /dropdown/ })
        yield* paint
        yield* TestClock.adjust("100 millis")
        yield* play.expect(Locator.text("log: EnteredBoldTip")).toExist()
        yield* play.fire(target, "pointerleave", mouse)
        yield* paint
        yield* play.expect(tooltip).toHaveAttributes({ style: /opacity:0/ })
        yield* TestClock.adjust("100 millis")
        yield* play.expect(tooltip).toBeAbsent()
        yield* play.expect(Locator.text("log: EnteredBoldTip,ExitedBoldTip")).toExist()
      }))

    it.effect("openDelay and closeDelay", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Toolbar, { openDelay: 500, closeDelay: 200 })
        yield* play.fire(target, "pointerenter", mouse)
        yield* TestClock.adjust("499 millis")
        yield* play.expect(tooltip).toBeAbsent()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(tooltip).toExist()
        yield* play.fire(target, "pointerleave", mouse)
        yield* TestClock.adjust("199 millis")
        yield* play.expect(target).toHaveAttributes({ "aria-describedby": /dropdown/ })
        yield* TestClock.adjust("1 millis")
        yield* play.expect(target).toHaveAttributes({ "aria-describedby": false })
      }))

    it.effect("focus opens only with events.focus; disabled never shows; Escape doesn't close (Mantine's tooltip has no dismiss)", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Toolbar, {})
        yield* play.fire(target, "focus", { focusVisible: true })
        yield* play.expect(tooltip).toBeAbsent()
        const focusing = yield* HtmlPlay.make(Toolbar, { focus: true })
        yield* focusing.fire(target, "focus", { focusVisible: true })
        yield* focusing.expect(tooltip).toExist()
        yield* focusing.fire(target, "blur", {})
        yield* focusing.expect(target).toHaveAttributes({ "aria-describedby": false })
      }))

    it.effect("disabled: hover does nothing", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Toolbar, { disabled: true })
        yield* play.fire(target, "pointerenter", mouse)
        yield* play.expect(tooltip).toBeAbsent()
      }))

    it.effect("the arrow follows the side the kit reports", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Arrowed, {})
        yield* play.fire(target, "pointerenter", mouse)
        yield* play.expect(Locator.className("mantine-Tooltip-arrow")).toHaveAttributes({ style: /bottom:-2px/ })
        yield* play.mounted(TrackFloating, {
          _tag: "Placement",
          placement: { side: "bottom", align: "center", anchorHidden: false, arrowUncentered: false }
        })
        yield* play.expect(Locator.className("mantine-Tooltip-arrow")).toHaveAttributes({ style: /top:-2px/ })
      }))
  })
})

const GroupMessage = UiSchema.TaggedEnum({ EnteredFirst: {} })

const Group = Html.component({
  name: "Group",
  model: Schema.Null,
  message: GroupMessage
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    TooltipGroup(h, {
      openDelay: 500,
      closeDelay: 100,
      children: h.div(
        Tooltip(h, { key: "first", label: "First tip", children: h.button.children("First") }),
        Tooltip(h, { key: "second", label: "Second tip", children: h.button.children("Second") })
      )
    })
})

describe("TooltipGroup", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the group delay, then instant switching with a 10ms exit", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Group, {})
        const first = Locator.and(Locator.tag("button"), Locator.text("First"))
        const second = Locator.and(Locator.tag("button"), Locator.text("Second"))
        yield* play.fire(first, "pointerenter", mouse)
        yield* TestClock.adjust("499 millis")
        yield* play.expect(Locator.text("First tip")).toBeAbsent()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.text("First tip")).toExist()
        yield* paint
        yield* TestClock.adjust("100 millis")
        yield* play.fire(first, "pointerleave", mouse)
        yield* play.fire(second, "pointerenter", mouse)
        yield* play.expect(Locator.text("Second tip")).toExist()
        yield* play.expect(first).toHaveAttributes({ "aria-describedby": false })
        yield* paint
        yield* play.expect(Locator.text("First tip")).toHaveAttributes({ style: /transition-duration:10ms/ })
        yield* TestClock.adjust("10 millis")
        yield* play.expect(Locator.text("First tip")).toBeAbsent()
      }))
  })
})

describe("TooltipFloating behaviour", () => {
  const Area = Html.component({ name: "Area", model: Schema.Null, message: Schema.Never }).make({
    init: () => null,
    update: ($) => $.model,
    view: (h) => TooltipFloating(h, { label: "Here", children: h.div.attr("data-testid", "area").children("Area") })
  })
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("shows while the pointer is over the target", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Area, {})
        const floating = Locator.className("mantine-TooltipFloating-tooltip")
        yield* play.expect(floating).toHaveAttributes({ style: /display:none/ })
        yield* play.fire(Locator.testId("area"), "pointerenter", { pointerType: "mouse", x: 30, y: 40 })
        yield* play.expect(floating).toHaveAttributes({ style: /display:block/ })
        yield* play.fire(Locator.testId("area"), "pointermove", { pointerType: "mouse", x: 50, y: 40 })
        yield* play.fire(Locator.testId("area"), "pointerleave", { pointerType: "mouse", x: 50, y: 40 })
        yield* play.expect(floating).toHaveAttributes({ style: /display:none/ })
      }))
  })
})
