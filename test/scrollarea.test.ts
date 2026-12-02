import { ScrollArea as MScrollArea, ScrollAreaAutosize as MScrollAreaAutosize } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  getScrollPositionFromPointer,
  getThumbOffsetFromScroll,
  getThumbSize,
  isScrollingWithinScrollbarBounds,
  MeasureScrollAreaViewport,
  ScrollArea,
  ScrollAreaAutosize,
  ScrollAreaFrame,
  ScrollAreaFrameEvents,
  ScrollAreaFrameMessage,
  type ScrollAreaFrameProps,
  ScrollViewport,
  TrackScrollAreaScrollbar,
  type ViewportSample,
  WaitBeforeHideScrollbars,
  WaitBeforeHideScrollbar,
  WaitForScrollEnd
} from "../src/components/ScrollArea.ts"
import { expectParity, m } from "./parity.ts"

describe("ScrollArea parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default (hover)", {}],
    ["type always", { type: "always" }],
    ["type never", { type: "never" }],
    ["type scroll", { type: "scroll" }],
    ["type auto", { type: "auto" }],
    ["scrollbars x", { type: "always", scrollbars: "x" }],
    ["scrollbars y", { type: "always", scrollbars: "y" }],
    ["scrollbars false", { type: "always", scrollbars: false }],
    ["offsetScrollbars true", { offsetScrollbars: true }],
    ["offsetScrollbars x", { offsetScrollbars: "x", type: "always" }],
    ["offsetScrollbars y", { offsetScrollbars: "y", type: "scroll" }],
    ["offsetScrollbars present", { offsetScrollbars: "present", type: "always" }],
    ["scrollbarSize number", { scrollbarSize: 6 }],
    ["scrollbarSize string", { scrollbarSize: "1rem" }],
    ["overscrollBehavior xy", { overscrollBehavior: "contain" }],
    ["overscrollBehavior x", { overscrollBehavior: "none", scrollbars: "x" }],
    ["overscrollBehavior y", { overscrollBehavior: "contain", scrollbars: "y" }],
    ["overscrollBehavior no scrollbars", { overscrollBehavior: "contain", scrollbars: false }],
    ["verticalScrollbarPosition", { verticalScrollbarPosition: "left", type: "always" }],
    ["dir", { dir: "rtl", type: "always" }],
    ["style props, className, style, mod, variant", {
      h: 200,
      mt: "md",
      className: "c",
      style: { color: "red" },
      mod: { tone: "x" },
      variant: "v"
    }],
    ["styles api", {
      type: "always",
      classNames: { root: "r", viewport: "v", content: "c", scrollbar: "s" },
      styles: { viewport: { padding: "1px" }, scrollbar: { right: "2px" } },
      attributes: { viewport: { "data-test": "vp" } }
    }],
    ["unstyled", { unstyled: true, type: "always" }],
    ["responsive style props", { h: { base: 100, md: 300 } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => ScrollArea(h, { ...props, children: h.p("Content") } as any),
        m(MScrollArea, props, m("p", null, "Content"))
      ))
  }

  it.effect("viewportProps", () =>
    expectParity(
      (h) =>
        ScrollArea(h, {
          viewportProps: { id: "vp", style: { color: "red" }, attributes: { "aria-label": "List" } },
          children: "x"
        }),
      m(MScrollArea, { viewportProps: { id: "vp", style: { color: "red" }, "aria-label": "List" } }, "x")
    ))
})

describe("ScrollAreaAutosize parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { mah: 100 }],
    ["scrollbars y, className, style", { mah: 100, scrollbars: "y", className: "c", style: { color: "red" } }],
    ["scrollbars x", { scrollbars: "x" }],
    ["scrollbars false", { scrollbars: false }],
    ["type always, classNames, variant", { type: "always", classNames: { root: "r" }, variant: "v", mt: 4 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => ScrollAreaAutosize(h, { ...props, children: "Content" } as any),
        m(MScrollAreaAutosize, props, "Content")
      ))
  }
})

describe("ScrollArea math", () => {
  const sizes = { content: 1000, viewport: 200, scrollbar: { size: 200, paddingStart: 5, paddingEnd: 5 } }
  it("thumb size is the viewport's share of the track, at least 18px", () => {
    assert.strictEqual(getThumbSize(sizes), 38)
    assert.strictEqual(getThumbSize({ ...sizes, content: 100000 }), 18)
  })
  it("thumb offset follows the scroll offset", () => {
    assert.strictEqual(getThumbOffsetFromScroll(0, sizes), 0)
    assert.strictEqual(getThumbOffsetFromScroll(800, sizes), 152)
    assert.strictEqual(getThumbOffsetFromScroll(5000, sizes), 152)
    assert.strictEqual(getThumbOffsetFromScroll(-400, sizes, "rtl"), -76)
  })
  it("pointer position maps to a scroll offset", () => {
    assert.strictEqual(getScrollPositionFromPointer(5 + 19, 0, sizes), 0)
    assert.strictEqual(getScrollPositionFromPointer(195 - 19, 0, sizes), 800)
    assert.strictEqual(getScrollPositionFromPointer(195 - 38, 0, sizes, "rtl"), -100)
  })
  it("wheel is cancelled only inside the scroll range", () => {
    assert.isTrue(isScrollingWithinScrollbarBounds(10, 100))
    assert.isFalse(isScrollingWithinScrollbarBounds(0, 100))
    assert.isFalse(isScrollingWithinScrollbarBounds(100, 100))
  })
})

const frameProps = (overrides: Partial<ScrollAreaFrameProps> = {}): ScrollAreaFrameProps => {
  const element = { className: "", style: {}, attributes: {} }
  return {
    type: "hover",
    scrollHideDelay: 1000,
    scrollbars: "xy",
    offsetScrollbars: "none",
    verticalScrollbarPosition: null,
    startScrollPosition: null,
    dir: "ltr",
    root: element,
    viewport: element,
    content: element,
    scrollbar: element,
    thumb: element,
    corner: element,
    ...overrides
  }
}

const sample = (overrides: Partial<ViewportSample> = {}): ViewportSample => ({
  scrolled: false,
  scrollTop: 0,
  scrollLeft: 0,
  scrollHeight: 1000,
  scrollWidth: 300,
  clientHeight: 200,
  clientWidth: 300,
  offsetHeight: 200,
  offsetWidth: 300,
  ...overrides
})

describe("ScrollArea frame story", () => {
  it.effect("reports scroll offsets and each edge once it's reached", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollAreaFrame, frameProps())
      s.send(ScrollAreaFrameMessage.MeasuredViewport({ sample: sample() }))
      assert.isTrue(s.model.mounted)
      s.emitted(ScrollAreaFrameEvents.ChangedOverflow({ overflowing: true }))
      // The content fits horizontally, so the first scroll also reaches the right edge, as in Mantine.
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ scrolled: true, scrollTop: 400 }) }))
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 0, y: 400 }), ScrollAreaFrameEvents.ReachedRight())
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ scrolled: true, scrollTop: 800 }) }))
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 0, y: 800 }), ScrollAreaFrameEvents.ReachedBottom())
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ scrolled: true, scrollTop: 799.5 }) }))
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 0, y: 799.5 }))
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ scrolled: true, scrollTop: 0 }) }))
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 0, y: 0 }), ScrollAreaFrameEvents.ReachedTop())
    }))

  it.effect("reports horizontal edges", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollAreaFrame, frameProps())
      const wide = { scrollWidth: 900, clientWidth: 300 }
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ ...wide, scrolled: true, scrollLeft: 600 }) }))
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 600, y: 0 }), ScrollAreaFrameEvents.ReachedRight())
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ ...wide, scrolled: true, scrollLeft: 0 }) }))
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 0, y: 0 }), ScrollAreaFrameEvents.ReachedLeft())
    }))

  it.effect("hover: shows on enter, hides scrollHideDelay after leaving, unless re-entered", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollAreaFrame, frameProps({ scrollHideDelay: 300 }))
      s.send(ScrollAreaFrameMessage.EnteredRoot())
      assert.isTrue(s.model.hovered)
      s.send(ScrollAreaFrameMessage.LeftRoot()).expectExact(WaitBeforeHideScrollbars)
      assert.deepStrictEqual(s.pending[0]!.command.args, { run: 2, delay: 300 })
      s.send(ScrollAreaFrameMessage.EnteredRoot())
      s.resolve(WaitBeforeHideScrollbars, ScrollAreaFrameMessage.CompletedWaitBeforeHideScrollbars({ run: 2 }))
      assert.isTrue(s.model.hovered)
      s.send(ScrollAreaFrameMessage.LeftRoot()).expectExact(WaitBeforeHideScrollbars)
      s.resolve(WaitBeforeHideScrollbars, ScrollAreaFrameMessage.CompletedWaitBeforeHideScrollbars({ run: 4 }))
      assert.isFalse(s.model.hovered)
    }))

  it.effect("scroll: scrolling, idle after 100ms, hidden after the delay; interacting while hovered", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollAreaFrame, frameProps({ type: "scroll", scrollHideDelay: 500 }))
      s.send(ScrollAreaFrameMessage.ScrolledViewport({ sample: sample({ scrolled: true, scrollTop: 50 }) }))
        .expectExact(WaitForScrollEnd)
      s.emitted(ScrollAreaFrameEvents.Scrolled({ x: 0, y: 50 }), ScrollAreaFrameEvents.ReachedRight())
      assert.strictEqual(s.model.scrollState.vertical, "scrolling")
      assert.strictEqual(s.model.scrollState.horizontal, "hidden")
      s.resolve(
        WaitForScrollEnd,
        ScrollAreaFrameMessage.CompletedWaitForScrollEnd({ orientation: "vertical", run: 1 })
      ).expectExact(WaitBeforeHideScrollbar)
      assert.strictEqual(s.model.scrollState.vertical, "idle")
      s.send(ScrollAreaFrameMessage.EnteredScrollbar({ orientation: "vertical" }))
      assert.strictEqual(s.model.scrollState.vertical, "interacting")
      assert.isTrue(s.model.scrollbarHovered)
      // The pending hide belongs to an older run: it changes nothing.
      s.resolve(
        WaitBeforeHideScrollbar,
        ScrollAreaFrameMessage.CompletedWaitBeforeHideScrollbar({ orientation: "vertical", run: 2 })
      )
      assert.strictEqual(s.model.scrollState.vertical, "interacting")
      s.send(ScrollAreaFrameMessage.LeftScrollbar({ orientation: "vertical" })).expectExact(WaitBeforeHideScrollbar)
      assert.deepStrictEqual(s.pending[0]!.command.args, { orientation: "vertical", run: 4, delay: 500 })
      s.resolve(
        WaitBeforeHideScrollbar,
        ScrollAreaFrameMessage.CompletedWaitBeforeHideScrollbar({ orientation: "vertical", run: 4 })
      )
      assert.strictEqual(s.model.scrollState.vertical, "hidden")
    }))

  it.effect("dragging the track scrolls the viewport to the pointer, keeping the thumb's grab offset", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollAreaFrame, frameProps({ type: "always" }))
      s.send(ScrollAreaFrameMessage.MeasuredViewport({ sample: sample() }))
      s.emitted(ScrollAreaFrameEvents.ChangedOverflow({ overflowing: true }))
      s.send(ScrollAreaFrameMessage.MeasuredScrollbar({
        orientation: "vertical",
        size: 200,
        paddingStart: 5,
        paddingEnd: 5,
        offset: 10
      }))
      s.send(ScrollAreaFrameMessage.DraggedScrollbar({ orientation: "vertical", position: 195 - 19 }))
        .expectExact(ScrollViewport)
      assert.strictEqual((s.pending[0]!.command.args as { top: number }).top, 800)
      s.resolve(ScrollViewport, undefined as never)
      s.send(ScrollAreaFrameMessage.PressedThumb({ orientation: "vertical", offset: 4 }))
      assert.strictEqual(s.model.pointerOffset.vertical, 4)
      s.send(ScrollAreaFrameMessage.DraggedScrollbar({ orientation: "vertical", position: 9 }))
        .expectExact(ScrollViewport)
      assert.strictEqual((s.pending[0]!.command.args as { top: number }).top, 0)
      s.resolve(ScrollViewport, undefined as never)
      s.send(ScrollAreaFrameMessage.ReleasedThumb({ orientation: "vertical" }))
      assert.strictEqual(s.model.pointerOffset.vertical, 0)
    }))

  it.effect("the corner takes both scrollbars' sizes while both show", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(ScrollAreaFrame, frameProps({ type: "always" }))
      s.send(ScrollAreaFrameMessage.MeasuredScrollbar({
        orientation: "vertical",
        size: 200,
        paddingStart: 0,
        paddingEnd: 0,
        offset: 12
      }))
      s.send(ScrollAreaFrameMessage.MeasuredScrollbar({
        orientation: "horizontal",
        size: 300,
        paddingStart: 0,
        paddingEnd: 0,
        offset: 8
      }))
      assert.deepStrictEqual(s.model.corner, { width: 12, height: 8 })
    }))
})

// ---------------------------------------------------------------------------
// Behaviour in a tree: what the view renders from the measurements.

const HarnessMessage = UiSchema.TaggedEnum({
  ScrolledList: { x: Schema.Number, y: Schema.Number },
  ReachedListEnd: {},
  ChangedListOverflow: { overflowing: Schema.Boolean }
})

const harness = (options: { readonly type: "hover" | "always" | "auto" | "scroll" | "never"; readonly offset?: "present" }) =>
  Html.component({
    name: "ScrollHarness",
    model: Schema.Struct({ log: Schema.Array(Schema.String) }),
    message: HarnessMessage
  }).make({
    init: () => ({ log: [] }),
    update: ($, message) =>
      $.evolve({
        log: (log) => [
          ...log,
          HarnessMessage.match(message, {
            ScrolledList: ({ x, y }) => `scrolled ${x},${y}`,
            ReachedListEnd: () => "end",
            ChangedListOverflow: ({ overflowing }) => `overflow ${overflowing}`
          })
        ]
      }),
    view: (h, model) =>
      h.div.children(
        h.output.children(model.log.join("|")),
        ScrollArea(h, {
          type: options.type,
          scrollHideDelay: 200,
          ...(options.offset ? { offsetScrollbars: options.offset } : {}),
          onScrollPositionChange: ({ x, y }) => HarnessMessage.ScrolledList({ x, y }),
          onBottomReached: HarnessMessage.ReachedListEnd(),
          mod: "main",
          viewportProps: { id: "main" },
          children: h.p("Long content")
        }),
        ScrollAreaAutosize(h, {
          key: "auto",
          mah: 100,
          onOverflowChange: (overflowing) => HarnessMessage.ChangedListOverflow({ overflowing }),
          children: "Short"
        })
      )
  })

const root = Locator.attr("data-main")
const viewport = Locator.attr("id", "main")
const bar = (orientation: string) =>
  Locator.inside(root, Locator.and(Locator.attr("data-mantine-scrollbar"), Locator.attr("data-orientation", orientation)))
const vertical = bar("vertical")
const horizontal = bar("horizontal")
const thumb = Locator.inside(vertical, Locator.className("mantine-ScrollArea-thumb"))
const corner = Locator.className("mantine-ScrollArea-corner")
const log = HtmlLocator.role("status")

type AnyPlay = HtmlPlay.HtmlPlay<any, any, any>

const measure = (play: AnyPlay, s: Partial<ViewportSample> = {}) =>
  play.mounted(viewport, MeasureScrollAreaViewport, sample(s))

const measureBar = (play: AnyPlay, locator: Locator.Locator, size: number) =>
  play.mounted(locator, TrackScrollAreaScrollbar, { _tag: "Measured", size, paddingStart: 0, paddingEnd: 0, offset: 10 })

it.layer(TestHost.layer(), { buildPerTest: true })("ScrollArea behaviour", (it) => {
  it.effect("the first viewport report turns on scrolling, and always-scrollbars get a sized, placed thumb", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "always" }), {})
      yield* play.expect(viewport).toHaveStyle({ overflowX: "hidden", overflowY: "hidden" })
      yield* play.expect(thumb).toBeAbsent()
      yield* measure(play)
      yield* play.expect(viewport).toHaveStyle({ overflowX: "scroll", overflowY: "scroll" })
      yield* measureBar(play, vertical, 200)
      yield* play.expect(vertical).toHaveStyle({ "--sa-thumb-height": "40px" })
      yield* play.expect(thumb).toHaveAttribute("data-state", "visible")
      yield* play.expect(thumb).toHaveStyle({ transform: "translate3d(0, 0px, 0)", "--thumb-opacity": "1" })
      yield* measure(play, { scrolled: true, scrollTop: 400 })
      yield* play.expect(thumb).toHaveStyle({ transform: "translate3d(0, 80px, 0)" })
      yield* play.expect(log).toHaveText("scrolled 0,400")
      yield* measure(play, { scrolled: true, scrollTop: 800 })
      yield* play.expect(log).toHaveText("scrolled 0,400|scrolled 0,800|end")
    }))

  it.effect("the horizontal scrollbar shows no thumb while its axis fits", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "always" }), {})
      yield* measure(play)
      yield* measureBar(play, horizontal, 300)
      yield* play.expect(Locator.inside(horizontal, Locator.className("mantine-ScrollArea-thumb"))).toBeAbsent()
      yield* play.expect(horizontal).toHaveStyle({ "--sa-thumb-width": "300px" })
    }))

  it.effect("both scrollbars measured show the corner and set the corner variables", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "always" }), {})
      yield* measure(play)
      yield* measureBar(play, vertical, 200)
      yield* measureBar(play, horizontal, 300)
      yield* play.expect(corner).toHaveStyle({ width: "10px", height: "10px" })
      yield* play.expect(root).toHaveStyle({ "--sa-corner-width": "10px", "--sa-corner-height": "10px" })
      yield* play.fire(vertical, "pointerenter", {})
      yield* play.expect(corner).toHaveAttribute("data-hovered", "true")
      yield* play.fire(vertical, "pointerleave", {})
      yield* play.expect(corner).toHaveAttribute("data-hovered", false)
    }))

  it.effect("hover: scrollbars of overflowing axes show while hovered, and hide after the delay", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "hover" }), {})
      yield* play.expect(vertical).toBeAbsent()
      yield* measure(play)
      // Drawn while the axis overflows, hidden until the pointer is over the root.
      yield* play.expect(vertical).toHaveAttribute("data-state", "hidden")
      yield* play.fire(root, "pointerenter", {})
      yield* play.expect(vertical).toHaveAttribute("data-state", "visible")
      yield* play.expect(horizontal).toBeAbsent()
      yield* play.fire(root, "pointerleave", {})
      yield* play.expect(vertical).toHaveAttribute("data-state", "visible")
      yield* TestClock.adjust("200 millis")
      yield* play.expect(vertical).toHaveAttribute("data-state", "hidden")
    }))

  it.effect("auto: data-state follows overflow", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "auto" }), {})
      yield* play.expect(vertical).toHaveAttribute("data-state", "hidden")
      yield* measure(play)
      yield* play.expect(vertical).toHaveAttribute("data-state", "visible")
      yield* play.expect(horizontal).toHaveAttribute("data-state", "hidden")
    }))

  it.effect("scroll: visible while scrolling, hidden after idle + delay", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "scroll" }), {})
      yield* measure(play)
      yield* play.expect(vertical).toHaveAttribute("data-state", "hidden")
      yield* measure(play, { scrolled: true, scrollTop: 30 })
      yield* play.expect(vertical).toHaveAttribute("data-state", "visible")
      yield* play.expect(horizontal).toHaveAttribute("data-state", "hidden")
      yield* TestClock.adjust("100 millis")
      yield* play.expect(vertical).toHaveAttribute("data-state", "visible")
      yield* TestClock.adjust("200 millis")
      yield* play.expect(vertical).toHaveAttribute("data-state", "hidden")
    }))

  it.effect("never: scrollbars and corner are hidden", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "never" }), {})
      yield* measure(play)
      yield* play.expect(vertical).toHaveAttribute("data-hidden", "true")
      yield* play.expect(horizontal).toHaveAttribute("data-hidden", "true")
    }))

  it.effect("offsetScrollbars present: hidden flags follow overflow", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "always", offset: "present" }), {})
      yield* play.expect(viewport).toHaveAttribute("data-vertical-hidden", "true")
      yield* measure(play)
      yield* play.expect(viewport).toHaveAttribute("data-vertical-hidden", false)
      yield* play.expect(viewport).toHaveAttribute("data-horizontal-hidden", "true")
      yield* play.expect(vertical).toHaveAttribute("data-hidden", false)
      yield* play.expect(horizontal).toHaveAttribute("data-hidden", "true")
    }))

  it.effect("autosize reports overflow changes", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(harness({ type: "always" }), {})
      const autosize = Locator.inside(Locator.attr("data-autosize"), Locator.attr("data-scrollarea-viewport"))
      yield* play.mounted(autosize, MeasureScrollAreaViewport, sample({ scrollHeight: 50, clientHeight: 50 }))
      yield* play.expect(log).toHaveText("")
      yield* play.mounted(autosize, MeasureScrollAreaViewport, sample({ scrollHeight: 150, clientHeight: 100 }))
      yield* play.expect(log).toHaveText("overflow true")
      yield* play.mounted(autosize, MeasureScrollAreaViewport, sample({ scrollHeight: 100, clientHeight: 100 }))
      yield* play.expect(log).toHaveText("overflow true|overflow false")
    }))

  it.effect("the viewport mount gets the start position and the horizontal axis", () =>
    Effect.gen(function*() {
      const Start = Html.component({ name: "Start", model: Schema.Struct({}), message: Schema.Never }).make({
        init: () => ({}),
        update: ($) => $.model,
        view: (h) => ScrollArea(h, { scrollbars: "y", startScrollPosition: { y: 40 }, children: "x" })
      })
      const play = yield* HtmlPlay.make(Start, {})
      yield* play.expectMount(MeasureScrollAreaViewport({ start: { y: 40 }, horizontal: false }))
    }))
})

