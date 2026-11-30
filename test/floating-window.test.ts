// @vitest-environment happy-dom
import { FloatingWindow as MFloatingWindow } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import {
  applySize,
  calculateInitialPosition,
  clampDimension,
  clampToViewport,
  dragPosition,
  FloatingWindow,
  FloatingWindowState,
  FloatingWindowStateEvents,
  FloatingWindowStateMessage,
  type FloatingWindowStateProps,
  floatingWindowVars,
  getConstrainedPosition,
  getViewportLimits,
  isDragHandle,
  KEYBOARD_STEP,
  keyboardResize,
  parsePx,
  resizable,
  resolveMoveTo,
  TrackFloatingWindow,
  TrackResizeHandle
} from "../src/components/FloatingWindow.ts"
import { expectParity, m } from "./parity.ts"

// ---------------------------------------------------------------------------
// Parity: the server render (Mantine positions the window in effects)
// ---------------------------------------------------------------------------

// Mantine renders through a Portal, which renders nothing on the server;
// `withinPortal: false` renders in place, as the port always does.
describe("FloatingWindow parity (server render)", () => {
  const cases: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    ["default", {}],
    ["Paper props", { shadow: "md", radius: "lg", withBorder: true, p: "md" }],
    ["zIndex", { zIndex: 1000 }],
    ["zIndex string", { zIndex: "5" }],
    ["initial width clamped by min", { dimensions: { initialWidth: 50, minWidth: 100, maxWidth: 400 } }],
    ["initial width clamped by max, height", {
      dimensions: { initialWidth: 900, maxWidth: 400, initialHeight: 300, minHeight: 10, maxHeight: 200 }
    }],
    ["min/max without initial", { dimensions: { minWidth: 100, maxHeight: 300 } }],
    ["Styles API", {
      className: "c",
      style: { color: "red", right: "20px", bottom: "20px" },
      classNames: { root: "r" },
      styles: { root: { margin: "1px" } },
      attributes: { root: { "data-x": "1" } },
      vars: () => ({ root: { "--floating-window-z-index": "7" } }),
      mod: "m",
      variant: "v"
    }],
    ["unstyled keeps Paper's classes", { unstyled: true, shadow: "xs" }],
    ["drag options don't reach the DOM", {
      enabled: false,
      axis: "x",
      constrainToViewport: false,
      constrainOffset: 10,
      dragHandleSelector: ".h",
      excludeDragHandleSelector: "button",
      initialPosition: { top: 10, left: 10 }
    }],
    ["hiddenFrom", { hiddenFrom: "sm" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => FloatingWindow(h, { ...(props as any), children: "Content" }),
        m(MFloatingWindow, { ...props, withinPortal: false }, "Content")
      ))
  }

  it.effect("resize handle", () =>
    expectParity(
      (h) =>
        FloatingWindow(h, {
          dimensions: { initialWidth: 300, minWidth: 100, maxWidth: 500 },
          view: (floatingWindow) => [
            "Content",
            floatingWindow.resizeHandle({ className: "h", style: { color: "red" }, mt: "xs", mod: "x" }).children("⤡")
          ]
        }),
      m(
        MFloatingWindow,
        { dimensions: { initialWidth: 300, minWidth: 100, maxWidth: 500 }, withinPortal: false },
        "Content",
        m(MFloatingWindow.ResizeHandle, { className: "h", style: { color: "red" }, mt: "xs", mod: "x" }, "⤡")
      )
    ))

  it.effect("resize handle: aria-label and other attributes override, no dimensions", () =>
    expectParity(
      (h) =>
        FloatingWindow(h, {
          view: (floatingWindow) =>
            floatingWindow.resizeHandle({ "aria-label": "Resize notes", attrs: { title: "t", tabindex: "-1" } })
        }),
      m(
        MFloatingWindow,
        { withinPortal: false },
        m(MFloatingWindow.ResizeHandle, { "aria-label": "Resize notes", title: "t", tabIndex: -1 })
      )
    ))
})

describe("floatingWindowVars", () => {
  it("writes z-index and the clamped initial sizes", () => {
    assert.deepStrictEqual(floatingWindowVars(400, undefined), { "--floating-window-z-index": "400" })
    assert.deepStrictEqual(floatingWindowVars("9", { initialWidth: 10, minWidth: 20, initialHeight: 900, maxHeight: 50 }), {
      "--floating-window-z-index": "9",
      "--floating-window-width": "20px",
      "--floating-window-height": "50px"
    })
  })
})

// ---------------------------------------------------------------------------
// useFloatingWindow's math
// ---------------------------------------------------------------------------

const viewport = { width: 1000, height: 800 }
const size = { width: 200, height: 100 }

describe("useFloatingWindow math", () => {
  it("parsePx reads px lengths only", () => {
    assert.strictEqual(parsePx("12.5px"), 12.5)
    assert.strictEqual(parsePx("auto"), 0)
    assert.strictEqual(parsePx("10%"), 0)
  })

  it("clampToViewport keeps the window inside, offset from the edges", () => {
    assert.deepStrictEqual(clampToViewport({ x: -50, y: 900 }, size, viewport), { x: 0, y: 700 })
    assert.deepStrictEqual(clampToViewport({ x: 950, y: -5 }, size, viewport, 10), { x: 790, y: 10 })
    assert.deepStrictEqual(clampToViewport({ x: 300, y: 300 }, size, viewport, 10), { x: 300, y: 300 })
  })

  it("getConstrainedPosition only constrains with constrainToViewport", () => {
    assert.deepStrictEqual(getConstrainedPosition({ x: -50, y: 900 }, size, viewport, {}), { x: -50, y: 900 })
    assert.deepStrictEqual(
      getConstrainedPosition({ x: -50, y: 900 }, size, viewport, { constrainToViewport: true, constrainOffset: 5 }),
      { x: 5, y: 695 }
    )
  })

  it("calculateInitialPosition: initialPosition, then the element's insets, then the offset", () => {
    const insets = { left: 0, top: 0, right: 0, bottom: 0 }
    const at = (options: Parameters<typeof calculateInitialPosition>[1], measuredInsets = insets) =>
      calculateInitialPosition({ size, viewport, insets: measuredInsets }, options)
    assert.deepStrictEqual(at({ initialPosition: { top: 20, left: 30 } }), { x: 30, y: 20 })
    assert.deepStrictEqual(at({ initialPosition: { bottom: 20, right: 30 } }), { x: 770, y: 680 })
    // `left` wins over `right`, `top` over `bottom`.
    assert.deepStrictEqual(at({ initialPosition: { left: 1, right: 2, top: 3, bottom: 4 } }), { x: 1, y: 3 })
    // From the element's own insets: left/top, else right/bottom.
    assert.deepStrictEqual(at({}, { left: 40, top: 50, right: 0, bottom: 0 }), { x: 40, y: 50 })
    assert.deepStrictEqual(at({}, { left: 0, top: 0, right: 20, bottom: 30 }), { x: 780, y: 670 })
    // A window as wide as the viewport, with no insets, falls back to the offset.
    assert.deepStrictEqual(
      calculateInitialPosition({ size: viewport, viewport, insets }, { constrainOffset: 12 }),
      { x: 12, y: 12 }
    )
    // Constrained.
    assert.deepStrictEqual(
      at({ initialPosition: { left: -100, top: 5000 }, constrainToViewport: true, constrainOffset: 8 }),
      { x: 8, y: 692 }
    )
    assert.deepStrictEqual(at({ initialPosition: { left: -100, top: 5000 } }), { x: -100, y: 5000 })
  })

  it("resolveMoveTo: Mantine's setPosition", () => {
    const current = { x: 100, y: 100 }
    assert.deepStrictEqual(resolveMoveTo({ left: 10 }, current, size, viewport, {}), { x: 10, y: 100 })
    assert.deepStrictEqual(resolveMoveTo({ right: 10, bottom: 10 }, current, size, viewport, {}), { x: 790, y: 690 })
    assert.deepStrictEqual(resolveMoveTo({}, current, size, viewport, {}), current)
    assert.deepStrictEqual(
      resolveMoveTo({ left: -10, top: 9000 }, current, size, viewport, { constrainToViewport: true, constrainOffset: 4 }),
      { x: 4, y: 696 }
    )
  })

  it("dragPosition: from the grab point, constrained, axis-locked", () => {
    const base = { pointer: { x: 500, y: 400 }, grab: { x: 20, y: 10 }, current: { x: 100, y: 50 }, size, viewport }
    assert.deepStrictEqual(dragPosition(base), { x: 480, y: 390 })
    assert.deepStrictEqual(dragPosition({ ...base, axis: "x" }), { x: 480, y: 50 })
    assert.deepStrictEqual(dragPosition({ ...base, axis: "y" }), { x: 100, y: 390 })
    const out = { ...base, pointer: { x: -300, y: 2000 } }
    assert.deepStrictEqual(dragPosition(out), { x: -320, y: 1990 })
    assert.deepStrictEqual(dragPosition({ ...out, constrainToViewport: true }), { x: 0, y: 700 })
    assert.deepStrictEqual(dragPosition({ ...out, constrainToViewport: true, axis: "y" }), { x: 100, y: 700 })
  })

  it("isDragHandle: the whole window, a handle selector, excluded elements", () => {
    document.body.innerHTML =
      `<div id="root"><div class="title"><span id="t">T</span><button id="b">x</button></div><p id="body">B</p></div>`
    const root = document.getElementById("root")!
    const t = document.getElementById("t")!
    const b = document.getElementById("b")!
    const body = document.getElementById("body")!
    assert.isTrue(isDragHandle(root, body, {}))
    assert.isFalse(isDragHandle(root, b, { excludeDragHandleSelector: "button" }))
    assert.isTrue(isDragHandle(root, t, { dragHandleSelector: ".title" }))
    assert.isFalse(isDragHandle(root, body, { dragHandleSelector: ".title" }))
    assert.isFalse(isDragHandle(root, b, { dragHandleSelector: ".title", excludeDragHandleSelector: "button" }))
    assert.isFalse(isDragHandle(root, null, {}))
  })

  it("clampDimension, getViewportLimits, applySize", () => {
    assert.strictEqual(clampDimension(50, 100, 400), 100)
    assert.strictEqual(clampDimension(500, 100, 400), 400)
    assert.strictEqual(clampDimension(350, 100, 400, 300), 300)
    assert.strictEqual(clampDimension(350, undefined, undefined), 350)
    assert.deepStrictEqual(getViewportLimits({ x: 100, y: 50 }, viewport, {}), { maxWidth: undefined, maxHeight: undefined })
    assert.deepStrictEqual(
      getViewportLimits({ x: 100, y: 50 }, viewport, { constrainToViewport: true, constrainOffset: 10 }),
      { maxWidth: 890, maxHeight: 740 }
    )
    assert.deepStrictEqual(
      applySize({ width: 2000, height: null }, { x: 100, y: 50 }, viewport, { maxWidth: 1500 }, {
        constrainToViewport: true
      }),
      { width: 900, height: null }
    )
  })

  it("keyboardResize: arrows by KEYBOARD_STEP, Home/End to min/max, only resizable dimensions", () => {
    assert.strictEqual(KEYBOARD_STEP, 10)
    const both = { minWidth: 100, maxWidth: 500, minHeight: 50, maxHeight: 300 }
    assert.deepStrictEqual(keyboardResize("ArrowRight", size, both), { width: 210, height: null })
    assert.deepStrictEqual(keyboardResize("ArrowLeft", size, both), { width: 190, height: null })
    assert.deepStrictEqual(keyboardResize("ArrowDown", size, both), { width: null, height: 110 })
    assert.deepStrictEqual(keyboardResize("ArrowUp", size, both), { width: null, height: 90 })
    assert.deepStrictEqual(keyboardResize("Home", size, both), { width: 100, height: 50 })
    assert.deepStrictEqual(keyboardResize("End", size, both), { width: 500, height: 300 })
    assert.deepStrictEqual(keyboardResize("End", size, { initialWidth: 10 }), { width: 200, height: null })
    assert.isNull(keyboardResize("ArrowDown", size, { minWidth: 10 }))
    assert.isNull(keyboardResize("Enter", size, both))
    assert.isNull(keyboardResize("ArrowRight", size, undefined))
    assert.isTrue(resizable({ maxHeight: 1 }, "height"))
    assert.isFalse(resizable({ maxHeight: 1 }, "width"))
  })
})

// ---------------------------------------------------------------------------
// FloatingWindowState: update
// ---------------------------------------------------------------------------

const S = FloatingWindowState as unknown as Parameters<typeof Story.make>[0]
const stateProps = (over: Partial<FloatingWindowStateProps> = {}): FloatingWindowStateProps => ({
  enabled: true,
  constrainToViewport: true,
  ...over
})
const measured = (over: Partial<Record<string, number>> = {}) =>
  FloatingWindowStateMessage.MeasuredWindow({
    width: 200,
    height: 100,
    viewportWidth: 1000,
    viewportHeight: 800,
    left: 0,
    top: 0,
    right: 30,
    bottom: 40,
    ...over
  })
const model = (s: { model: unknown }) => s.model as any

describe("FloatingWindowState", () => {
  it.effect("places the window from its insets once measured, then drags it", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps())
      assert.isFalse(model(s).placed)
      s.send(measured())
      assert.include(model(s), { placed: true, x: 770, y: 660 })
      s.send(FloatingWindowStateMessage.PressedDragHandle({ x: 800, y: 700, left: 770, top: 660 }))
        .emitted(FloatingWindowStateEvents.StartedDrag())
      assert.include(model(s), { dragging: true, grabX: 30, grabY: 40 })
      assert.deepStrictEqual(s.subscriptions, ["lockSelection"])
      s.send(FloatingWindowStateMessage.MovedPointer({
        x: 300,
        y: 200,
        width: 200,
        height: 100,
        viewportWidth: 1000,
        viewportHeight: 800
      }))
        .emitted(FloatingWindowStateEvents.Moved({ x: 270, y: 160 }))
      // Constrained to the viewport.
      s.send(FloatingWindowStateMessage.MovedPointer({
        x: 5000,
        y: -100,
        width: 200,
        height: 100,
        viewportWidth: 1000,
        viewportHeight: 800
      }))
        .emitted(FloatingWindowStateEvents.Moved({ x: 800, y: 0 }))
      s.send(FloatingWindowStateMessage.ReleasedPointer()).emitted(FloatingWindowStateEvents.EndedDrag())
      assert.isFalse(model(s).dragging)
      assert.deepStrictEqual(s.subscriptions, [])
      // A move without a press does nothing.
      s.send(FloatingWindowStateMessage.MovedPointer({
        x: 1,
        y: 1,
        width: 200,
        height: 100,
        viewportWidth: 1000,
        viewportHeight: 800
      }))
      assert.include(model(s), { x: 800, y: 0 })
    }))

  it.effect("axis locks the other coordinate; enabled false ignores presses", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps({ axis: "y", initialPosition: { top: 10, left: 20 } }))
      s.send(measured())
      assert.include(model(s), { x: 20, y: 10 })
      s.send(FloatingWindowStateMessage.PressedDragHandle({ x: 20, y: 10, left: 20, top: 10 }))
        .emitted(FloatingWindowStateEvents.StartedDrag())
        .send(FloatingWindowStateMessage.MovedPointer({
          x: 500,
          y: 300,
          width: 200,
          height: 100,
          viewportWidth: 1000,
          viewportHeight: 800
        }))
        .emitted(FloatingWindowStateEvents.Moved({ x: 20, y: 300 }))
        .send(FloatingWindowStateMessage.ReleasedPointer())
        .emitted(FloatingWindowStateEvents.EndedDrag())

      const off = yield* Story.make(S, stateProps({ enabled: false }))
      off.send(measured()).send(FloatingWindowStateMessage.PressedDragHandle({ x: 1, y: 1, left: 0, top: 0 }))
      assert.isFalse(model(off).dragging)
    }))

  it.effect("re-constrains when the window resizes, without reporting a move", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps({ initialPosition: { top: 600, left: 700 } }))
      s.send(measured())
      assert.include(model(s), { x: 700, y: 600 })
      s.send(FloatingWindowStateMessage.ResizedWindow({
        width: 400,
        height: 300,
        viewportWidth: 1000,
        viewportHeight: 800
      }))
      assert.include(model(s), { x: 600, y: 500, width: 400, height: 300 })
      const free = yield* Story.make(S, stateProps({ constrainToViewport: false, initialPosition: { top: 600, left: 700 } }))
      free.send(measured()).send(FloatingWindowStateMessage.ResizedWindow({
        width: 400,
        height: 300,
        viewportWidth: 1000,
        viewportHeight: 800
      }))
      assert.include(model(free), { x: 700, y: 600 })
    }))

  it.effect("moveTo: a target that arrives before placement waits for it", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(S, stateProps({ moveTo: { right: 0, top: 20 } }))
      assert.deepStrictEqual(s.subscriptions, ["moveTo:20,null,0,null"])
      s.send(FloatingWindowStateMessage.ChangedMoveTo({ target: { right: 0, top: 20 } }))
      assert.isFalse(model(s).placed)
      s.send(measured()).emitted(FloatingWindowStateEvents.Moved({ x: 800, y: 20 }))
      assert.include(model(s), { x: 800, y: 20, pendingMoveTo: null })
      // Once placed, a new target moves the window at once, clamped.
      s.send(FloatingWindowStateMessage.ChangedMoveTo({ target: { left: -40 } }))
        .emitted(FloatingWindowStateEvents.Moved({ x: 0, y: 20 }))
    }))

  it.effect("pointer resize: from the press, clamped to dimensions and the viewport", () =>
    Effect.gen(function*() {
      const dimensions = { initialWidth: 200, minWidth: 150, maxWidth: 600, minHeight: 80 }
      const s = yield* Story.make(S, stateProps({ dimensions, initialPosition: { left: 100, top: 100 } }))
      s.send(measured())
      s.send(FloatingWindowStateMessage.PressedResizeHandle({ x: 300, y: 200 }))
        .emitted(FloatingWindowStateEvents.StartedResize())
      assert.deepStrictEqual(s.subscriptions, ["lockSelection"])
      s.send(FloatingWindowStateMessage.MovedResizePointer({ x: 350, y: 180, viewportWidth: 1000, viewportHeight: 800 }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 250, height: 80 }))
      assert.include(model(s), { styleWidth: 250, styleHeight: 80, valueNow: 250 })
      // Past maxWidth, and below minWidth.
      s.send(FloatingWindowStateMessage.MovedResizePointer({ x: 2000, y: 200, viewportWidth: 1000, viewportHeight: 800 }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 600, height: 100 }))
      s.send(FloatingWindowStateMessage.MovedResizePointer({ x: 0, y: 200, viewportWidth: 1000, viewportHeight: 800 }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 150, height: 100 }))
      // The viewport limits the width: 900 - 100 = 800 > maxWidth, so a smaller viewport.
      s.send(FloatingWindowStateMessage.MovedResizePointer({ x: 700, y: 200, viewportWidth: 500, viewportHeight: 800 }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 400, height: 100 }))
      s.send(FloatingWindowStateMessage.ReleasedResizeHandle()).emitted(FloatingWindowStateEvents.EndedResize())
      assert.isNull(model(s).resize)
    }))

  it.effect("keyboard resize: no start/end events", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(
        S,
        stateProps({ dimensions: { minWidth: 100, maxWidth: 300 }, initialPosition: { left: 0, top: 0 } })
      )
      // Before placement there's nothing to resize.
      s.send(FloatingWindowStateMessage.PressedResizeKey({ key: "ArrowRight" }))
      assert.isNull(model(s).styleWidth)
      s.send(measured())
      s.send(FloatingWindowStateMessage.PressedResizeKey({ key: "ArrowRight" }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 210, height: 100 }))
        .send(FloatingWindowStateMessage.PressedResizeKey({ key: "End" }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 300, height: 100 }))
        .send(FloatingWindowStateMessage.PressedResizeKey({ key: "Home" }))
        .emitted(FloatingWindowStateEvents.Resized({ width: 100, height: 100 }))
        .send(FloatingWindowStateMessage.PressedResizeKey({ key: "ArrowDown" }))
      assert.include(model(s), { styleWidth: 100, styleHeight: null, valueNow: 100 })
    }))

  it("parts: position and size styles once placed, the handle's ARIA", () => {
    const props = stateProps({ dimensions: { initialWidth: 50, minWidth: 100, maxWidth: 400 } })
    const base = Story.start(S, props).model as any
    const at = (over: object) =>
      Story.parts(FloatingWindowState as any, { model: { ...base, ...over }, props } as any) as any
    assert.deepStrictEqual(at({}).style, {})
    assert.isFalse(at({}).isDragging)
    assert.deepStrictEqual(at({ placed: true, x: 5, y: 6, styleWidth: 120 }).style, {
      left: "5px",
      top: "6px",
      right: "unset",
      bottom: "unset",
      width: "120px"
    })
  })
})

// ---------------------------------------------------------------------------
// FloatingWindow in a running app: the mounts' reports drive the view
// ---------------------------------------------------------------------------

const HarnessMessage = UiSchema.TaggedEnum({
  MovedNotes: { x: Schema.Number, y: Schema.Number },
  StartedDragNotes: {},
  EndedDragNotes: {},
  ResizedNotes: { width: Schema.Number, height: Schema.Number },
  StartedResizeNotes: {},
  EndedResizeNotes: {}
})

const Harness = Html.component({
  name: "FloatingWindowHarness",
  model: Schema.Array(Schema.String),
  message: HarnessMessage
}).make({
  init: () => [],
  update: ($, message) => [...$.model, JSON.stringify(message)],
  view: (h, log) =>
    h.div.children(
      h.output.attr("aria-label", "log").children(log.join("\n")),
      FloatingWindow(h, {
        dragHandleSelector: ".title",
        dimensions: { initialWidth: 200, minWidth: 100, maxWidth: 400 },
        onPositionChange: ({ x, y }) => HarnessMessage.MovedNotes({ x, y }),
        onDragStart: HarnessMessage.StartedDragNotes(),
        onDragEnd: HarnessMessage.EndedDragNotes(),
        onSizeChange: ({ width, height }) => HarnessMessage.ResizedNotes({ width, height }),
        onResizeStart: HarnessMessage.StartedResizeNotes(),
        onResizeEnd: HarnessMessage.EndedResizeNotes(),
        view: (floatingWindow) => [
          h.div.class("title").children(floatingWindow.isDragging ? "Dragging" : "Notes"),
          floatingWindow.resizeHandle()
        ]
      })
    )
})

const root = Locator.className("mantine-FloatingWindow-root")
const handle = HtmlLocator.role("separator", { name: "Resize window" })
const log = HtmlLocator.role("status", { name: "log" })

it.layer(TestHost.layer(), { buildPerTest: true })("FloatingWindow behaviour", (it) => {
  it.effect("placed once measured; a drag moves it, sets data-dragging and reports to the caller", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.expectMount(TrackFloatingWindow({
        enabled: true,
        dragHandleSelector: ".title",
        excludeDragHandleSelector: null,
        placement: JSON.stringify([null, null, null, null, true, null])
      }))
      yield* play.expectMount(TrackResizeHandle({ active: true }))
      // Server render and first paint: no position yet, no aria-valuenow.
      yield* play.expect(root).toHaveStyle({ left: false, "--floating-window-width": "200px" })
      yield* play.expect(handle).toHaveAttributes({ "aria-valuemin": "100", "aria-valuemax": "400", "aria-valuenow": false })
      yield* play.mounted(TrackFloatingWindow, measured())
      yield* play.expect(root).toHaveStyle({ left: "770px", top: "660px", right: "unset", bottom: "unset" })
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "200")
      yield* play.mounted(
        TrackFloatingWindow,
        FloatingWindowStateMessage.PressedDragHandle({ x: 780, y: 670, left: 770, top: 660 })
      )
      yield* play.expect(root).toHaveAttribute("data-dragging", "true")
      yield* play.expect(Locator.text("Dragging")).toExist()
      yield* play.mounted(
        TrackFloatingWindow,
        FloatingWindowStateMessage.MovedPointer({
          x: 110,
          y: 60,
          width: 200,
          height: 100,
          viewportWidth: 1000,
          viewportHeight: 800
        })
      )
      yield* play.expect(root).toHaveStyle({ left: "100px", top: "50px" })
      yield* play.mounted(TrackFloatingWindow, FloatingWindowStateMessage.ReleasedPointer())
      yield* play.expect(root).toHaveAttribute("data-dragging", false)
      yield* play.expect(log).toHaveText(
        [
          JSON.stringify(HarnessMessage.StartedDragNotes()),
          JSON.stringify(HarnessMessage.MovedNotes({ x: 100, y: 50 })),
          JSON.stringify(HarnessMessage.EndedDragNotes())
        ].join(" ")
      )
    }))

  it.effect("the handle resizes with the pointer and the keyboard", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.mounted(TrackFloatingWindow, measured({ left: 10, top: 10 }))
      yield* play.mounted(TrackResizeHandle, FloatingWindowStateMessage.PressedResizeHandle({ x: 210, y: 110 }))
      yield* play.mounted(
        TrackResizeHandle,
        FloatingWindowStateMessage.MovedResizePointer({ x: 260, y: 300, viewportWidth: 1000, viewportHeight: 800 })
      )
      yield* play.expect(root).toHaveStyle({ width: "250px", height: false })
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "250")
      yield* play.mounted(TrackResizeHandle, FloatingWindowStateMessage.ReleasedResizeHandle())
      yield* play.keydown(handle, "ArrowLeft")
      yield* play.expect(root).toHaveStyle({ width: "240px" })
      yield* play.keydown(handle, "End")
      yield* play.expect(root).toHaveStyle({ width: "400px" })
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "400")
      // Height isn't resizable here, so ArrowDown keeps its default.
      yield* play.keydown(handle, "ArrowDown")
      yield* play.expectIgnored()
      yield* play.expect(log).toHaveText(
        [
          JSON.stringify(HarnessMessage.StartedResizeNotes()),
          JSON.stringify(HarnessMessage.ResizedNotes({ width: 250, height: 100 })),
          JSON.stringify(HarnessMessage.EndedResizeNotes()),
          JSON.stringify(HarnessMessage.ResizedNotes({ width: 240, height: 100 })),
          JSON.stringify(HarnessMessage.ResizedNotes({ width: 400, height: 100 }))
        ].join(" ")
      )
    }))
})

// ---------------------------------------------------------------------------
// The mounts' bodies against a DOM: Mantine's mouse listeners
// ---------------------------------------------------------------------------

/** Runs a mount's body on `node` (TestHost records mounts without running them), collecting what it sends. */
const runMount = (mount: unknown, node: HTMLElement, sent: Array<FloatingWindowStateMessage>) => {
  const issued = mount as {
    readonly args: unknown
    readonly run: (node: unknown, args: unknown, changes: unknown, send: (result: any) => Effect.Effect<void>) => any
  }
  const body: Effect.Effect<void> = issued.run(
    node,
    issued.args,
    Stream.make(issued.args),
    (result: FloatingWindowStateMessage) => Effect.sync(() => void sent.push(result))
  )
  return Effect.forkScoped(body)
}

const mouse = (target: EventTarget, type: string, init: MouseEventInit = {}) =>
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }))

describe("TrackFloatingWindow and TrackResizeHandle bodies", () => {
  it.live("report the measurement, a drag from a handle, and keep the handle's press to itself", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<div id="root" style="left: 12px; top: 7px"><div class="title"><span id="t">T</span>` +
        `<button id="b">x</button></div><p id="body">B</p><div id="handle"></div></div>`
      const rootNode = document.getElementById("root")!
      const handleNode = document.getElementById("handle")!
      const sent: Array<FloatingWindowStateMessage> = []
      const resized: Array<FloatingWindowStateMessage> = []
      yield* runMount(
        TrackFloatingWindow({
          enabled: true,
          dragHandleSelector: ".title",
          excludeDragHandleSelector: "button",
          placement: "p"
        }),
        rootNode,
        sent
      )
      yield* runMount(TrackResizeHandle({ active: true }), handleNode, resized)
      yield* Effect.yieldNow
      const tags = () => sent.map((message) => message._tag).filter((tag) => tag !== "ResizedWindow")
      assert.deepStrictEqual(tags(), ["MeasuredWindow"])
      assert.include(sent[0] as object, { left: 12, top: 7 })

      // Outside the handle selector, inside the excluded element, a secondary button: no drag.
      mouse(document.getElementById("body")!, "mousedown", { clientX: 1, clientY: 1 })
      mouse(document.getElementById("b")!, "mousedown", { clientX: 1, clientY: 1 })
      mouse(document.getElementById("t")!, "mousedown", { clientX: 1, clientY: 1, button: 2 })
      mouse(document, "mousemove", { clientX: 2, clientY: 2 })
      yield* Effect.yieldNow
      assert.deepStrictEqual(tags(), ["MeasuredWindow"])

      mouse(document.getElementById("t")!, "mousedown", { clientX: 30, clientY: 40 })
      mouse(document, "mousemove", { clientX: 50, clientY: 60 })
      mouse(document, "mouseup")
      mouse(document, "mousemove", { clientX: 70, clientY: 80 })
      yield* Effect.yieldNow
      assert.deepStrictEqual(tags(), ["MeasuredWindow", "PressedDragHandle", "MovedPointer", "ReleasedPointer"])
      assert.include(sent.find((message) => message._tag === "MovedPointer") as object, { x: 50, y: 60 })
      assert.strictEqual(document.body.style.userSelect, "")

      // The resize handle's press doesn't reach the window's drag.
      const before = tags().length
      mouse(handleNode, "mousedown", { clientX: 5, clientY: 6 })
      mouse(document, "mousemove", { clientX: 15, clientY: 26 })
      mouse(document, "mouseup")
      yield* Effect.yieldNow
      assert.strictEqual(tags().length, before)
      assert.deepStrictEqual(resized.map((message) => message._tag), [
        "PressedResizeHandle",
        "MovedResizePointer",
        "ReleasedResizeHandle"
      ])
      assert.include(resized[1] as object, { x: 15, y: 26 })
    }).pipe(Effect.scoped))
})
