import { Splitter as MSplitter } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  applySplitterConstraints,
  detectPixelMode,
  getPaneFlexStyle,
  MeasureSplitter,
  Splitter,
  type SplitterPaneOptions
} from "../src/components/Splitter.ts"
import { expectParity, m } from "./parity.ts"

const MPane = (MSplitter as any).Pane

type Pane = Omit<SplitterPaneOptions<never>, "children">

const parity = (
  props: Record<string, unknown>,
  panes: ReadonlyArray<Pane>,
  port: Record<string, unknown> = props
) =>
  expectParity(
    (h) => Splitter(h, { ...(port as any), panes: panes.map((pane, i) => ({ ...pane, children: `p${i}` })) }),
    m(MSplitter, props, ...panes.map((pane, i) => m(MPane, pane, `p${i}`)))
  )

const two: ReadonlyArray<Pane> = [{ defaultSize: 30 }, { defaultSize: 70 }]

describe("Splitter parity", () => {
  it.effect("default", () => parity({}, two))
  it.effect("vertical", () => parity({ orientation: "vertical" }, two))
  it.effect("three panes with min and max", () =>
    parity({}, [{ defaultSize: 20, min: 10, max: 40 }, { defaultSize: 50 }, { defaultSize: 30, min: "15%" }]))
  it.effect("percent strings", () => parity({}, [{ defaultSize: "25%" }, { defaultSize: "75%" }]))
  it.effect("pixel mode: px, rem and weights", () =>
    parity({}, [{ defaultSize: "200px", min: "100px" }, { defaultSize: 2 }, { defaultSize: "10rem", max: "20rem" }]))
  it.effect("pixel mode from step", () => parity({ step: "10px" }, two))
  it.effect("controlled sizes with a collapsed pane", () =>
    parity({ sizes: [0, 100] }, [{ defaultSize: 30, collapsible: true }, { defaultSize: 70 }]))
  it.effect("lineSize and handleColor", () => parity({ lineSize: 4, handleColor: "red" }, two))
  it.effect("css handle color, string lineSize", () => parity({ lineSize: "3px", handleColor: "#abc" }, two))
  it.effect("without handle", () => parity({ withHandle: false }, two))
  it.effect("root styles api and style props", () =>
    parity({
      className: "c",
      classNames: { root: "r", pane: "pn", handle: "hd", thumb: "th" },
      styles: { pane: { color: "red" }, thumb: { opacity: "0.5" } },
      style: { margin: "1px" },
      mt: "md",
      mod: { tone: "x" },
      variant: "v"
    }, two))
  it.effect("unstyled", () => parity({ unstyled: true }, two))
  it.effect("pane props", () =>
    parity({ classNames: { pane: "root-pane" } }, [
      { defaultSize: 40, className: "own", classNames: { pane: "pc" }, styles: { pane: { padding: "2px" } }, style: { color: "blue" }, mod: "m", p: "xs" },
      { defaultSize: 60, mod: { x: 1 } }
    ]))
  it.effect("handle icon", () =>
    expectParity(
      (h) => Splitter(h, { handleIcon: h.b("||"), panes: [{ defaultSize: 50, children: "a" }, { defaultSize: 50, children: "b" }] }),
      m(MSplitter, { handleIcon: m("b", null, "||") }, m(MPane, { defaultSize: 50 }, "a"), m(MPane, { defaultSize: 50 }, "b"))
    ))
  it.effect("getHandleProps", () => {
    const get = (index: number) =>
      index === 0
        ? { className: "h0", style: { color: "red" }, mod: { first: true }, withHandle: false, tabIndex: 3, attributes: { "aria-label": "Resize" } }
        : { disabled: true, tabIndex: 5 }
    const mget = (index: number) => {
      const { attributes, ...rest } = get(index) as any
      return { ...rest, ...attributes }
    }
    return expectParity(
      (h) => Splitter(h, { getHandleProps: get, panes: [10, 20, 70].map((size) => ({ defaultSize: size, children: "x" })) }),
      m(MSplitter, { getHandleProps: mget }, ...[10, 20, 70].map((size) => m(MPane, { defaultSize: size }, "x")))
    )
  })
})

// ---------------------------------------------------------------------------
// Behaviour
// ---------------------------------------------------------------------------

const PaneSizeSchema = Schema.Union([Schema.Number, Schema.String])

const HarnessMessage = UiSchema.TaggedEnum({
  ResizedPanes: { sizes: Schema.Array(PaneSizeSchema) },
  StartedResize: { index: Schema.Number },
  EndedResize: { index: Schema.Number, sizes: Schema.Array(PaneSizeSchema) },
  ChangedCollapse: { index: Schema.Number, collapsed: Schema.Boolean },
  PressedHandleKey: { key: Schema.String },
  DoubleClickedHandle: {}
})

const HarnessProps = Schema.Struct({
  sizes: Schema.Array(PaneSizeSchema),
  panes: Schema.Array(Schema.Struct({
    defaultSize: PaneSizeSchema,
    min: Schema.optional(PaneSizeSchema),
    max: Schema.optional(PaneSizeSchema),
    collapsible: Schema.optional(Schema.Boolean)
  })),
  orientation: Schema.optional(Schema.Literals(["horizontal", "vertical"])),
  dir: Schema.optional(Schema.Literals(["ltr", "rtl"])),
  redistribute: Schema.optional(Schema.Literals(["nearest", "equal"])),
  disabled: Schema.optional(Schema.Boolean),
  withCallbacks: Schema.optional(Schema.Boolean)
})

const Harness = Html.component({
  name: "SplitterHarness",
  props: HarnessProps,
  model: Schema.Struct({ sizes: Schema.Array(PaneSizeSchema), log: Schema.Array(Schema.String) }),
  message: HarnessMessage
}).make({
  init: ({ props }) => ({ sizes: props.sizes, log: [] }),
  update: {
    ResizedPanes: ($, { sizes }) => $.evolve({ sizes }),
    StartedResize: ($, { index }) => $.evolve({ log: (log) => [...log, `start ${index}`] }),
    EndedResize: ($, { index, sizes }) => $.evolve({ log: (log) => [...log, `end ${index} ${sizes.join("/")}`] }),
    ChangedCollapse: ($, { index, collapsed }) => $.evolve({ log: (log) => [...log, `collapse ${index} ${collapsed}`] }),
    PressedHandleKey: ($, { key }) => $.evolve({ log: (log) => [...log, `key ${key}`] }),
    DoubleClickedHandle: ($) => $.evolve({ log: (log) => [...log, "dblclick"] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.attr("aria-label", "sizes").children(model.sizes.map((size) => typeof size === "number" ? String(Math.round(size * 100) / 100) : size).join("/")),
      h.output.attr("aria-label", "log").children(model.log.join(";")),
      Splitter(h, {
        sizes: model.sizes,
        orientation: h.props.orientation,
        dir: h.props.dir,
        redistribute: h.props.redistribute,
        onSizeChange: (sizes) => HarnessMessage.ResizedPanes({ sizes }),
        onResizeStart: (index) => HarnessMessage.StartedResize({ index }),
        onResizeEnd: (index, sizes) => HarnessMessage.EndedResize({ index, sizes }),
        onCollapseChange: (index, collapsed) => HarnessMessage.ChangedCollapse({ index, collapsed }),
        getHandleProps: () => ({
          disabled: h.props.disabled,
          ...(h.props.withCallbacks
            ? {
              onKeyDown: ({ key }: { readonly key: string }) => HarnessMessage.PressedHandleKey({ key }),
              onDoubleClick: HarnessMessage.DoubleClickedHandle()
            }
            : {})
        }),
        panes: h.props.panes.map((pane, i) => ({ ...pane, children: `pane ${i}` }))
      })
    )
})

const sizes = HtmlLocator.role("status", { name: "sizes" })
const log = HtmlLocator.role("status", { name: "log" })
const handle = HtmlLocator.role("separator")
const pointer = (x: number, y = 0) => ({
  button: 0, x, y, shift: false, ctrl: false, alt: false, meta: false, pointerId: 1, pointerType: "mouse"
})
const key = (k: string, shift = false) => ({
  key: k, code: "", shift, ctrl: false, alt: false, meta: false, composing: false, repeat: false, editable: false,
  selectionStart: null, selectionEnd: null, selectionDirection: null
})
const measure = { width: 1000, height: 500, rootFontSize: 16 }

const twoPanes = { sizes: [30, 70], panes: [{ defaultSize: 30 }, { defaultSize: 70 }] }

it.layer(TestHost.layer(), { buildPerTest: true })("Splitter behaviour", (it) => {
  it.effect("arrow keys step the sizes, Shift by shiftStep", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, twoPanes)
      yield* play.mounted(MeasureSplitter, measure)
      yield* play.keydown(handle, "ArrowRight")
      yield* play.expect(sizes).toHaveText("31/69")
      yield* play.keydown(handle, "ArrowLeft", { shift: true })
      yield* play.expect(sizes).toHaveText("21/79")
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "21")
    }))

  it.effect("arrows across the orientation are ignored", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, twoPanes)
      yield* play.fire(handle, "keydown", key("ArrowDown"))
      yield* play.expectIgnored()
      yield* play.expect(sizes).toHaveText("30/70")
    }))

  it.effect("vertical: up and down", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { ...twoPanes, orientation: "vertical" })
      yield* play.keydown(handle, "ArrowDown")
      yield* play.expect(sizes).toHaveText("31/69")
      yield* play.keydown(handle, "ArrowUp")
      yield* play.expect(sizes).toHaveText("30/70")
    }))

  it.effect("rtl flips horizontal arrows", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { ...twoPanes, dir: "rtl" })
      yield* play.keydown(handle, "ArrowRight")
      yield* play.expect(sizes).toHaveText("29/71")
    }))

  it.effect("Home and End go to min and max, clamped by the neighbour", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {
        sizes: [30, 70],
        panes: [{ defaultSize: 30, min: 10, max: 60 }, { defaultSize: 70, min: 50 }]
      })
      yield* play.expect(handle).toHaveAttribute("aria-valuemin", "10")
      yield* play.expect(handle).toHaveAttribute("aria-valuemax", "60")
      yield* play.keydown(handle, "Home")
      yield* play.expect(sizes).toHaveText("10/90")
      yield* play.keydown(handle, "End")
      yield* play.expect(sizes).toHaveText("50/50")
    }))

  it.effect("Enter collapses and expands a collapsible pane", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {
        sizes: [30, 70],
        panes: [{ defaultSize: 30, collapsible: true }, { defaultSize: 70 }]
      })
      yield* play.keydown(handle, "Enter")
      yield* play.expect(sizes).toHaveText("0/100")
      yield* play.expect(log).toHaveText("collapse 0 true")
      yield* play.expect(Locator.text("pane 0")).toHaveAttribute("data-collapsed", "true")
      yield* play.keydown(handle, "Enter")
      yield* play.expect(sizes).toHaveText("30/70")
      yield* play.expect(log).toHaveText("collapse 0 true;collapse 0 false")
    }))

  it.effect("Enter without a collapsible pane is ignored", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, twoPanes)
      yield* play.fire(handle, "keydown", key("Enter"))
      yield* play.expectIgnored()
    }))

  it.effect("dragging a handle resizes, reports start and end", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, twoPanes)
      yield* play.mounted(MeasureSplitter, measure)
      yield* play.fire(handle, "pointerdown", pointer(300))
      yield* play.expect(log).toHaveText("start 0")
      yield* play.expect(handle).toHaveAttribute("data-active", "true")
      yield* play.expect(Locator.className("mantine-Splitter-thumb")).toHaveAttribute("data-active", "true")
      yield* play.fire(handle, "pointermove", pointer(400))
      yield* play.expect(sizes).toHaveText("40/60")
      yield* play.fire(handle, "pointerup", pointer(450))
      yield* play.expect(sizes).toHaveText("45/55")
      yield* play.expect(log).toHaveText("start 0;end 0 45/55")
      yield* play.expect(handle).toHaveAttribute("data-active", false)
    }))

  it.effect("moves without a press are ignored", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, twoPanes)
      yield* play.fire(handle, "pointermove", pointer(400))
      yield* play.expectIgnored()
    }))

  it.effect("only the primary button starts a drag", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, twoPanes)
      yield* play.fire(handle, "pointerdown", { ...pointer(300), button: 2 })
      yield* play.expectIgnored()
    }))

  it.effect("a drag below the threshold collapses a collapsible pane", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {
        sizes: [30, 70],
        panes: [{ defaultSize: 30, collapsible: true, min: 20 }, { defaultSize: 70 }]
      })
      yield* play.mounted(MeasureSplitter, measure)
      yield* play.fire(handle, "pointerdown", pointer(300))
      yield* play.fire(handle, "pointermove", pointer(150))
      yield* play.expect(sizes).toHaveText("0/100")
      yield* play.fire(handle, "pointercancel", pointer(150))
      yield* play.expect(log).toHaveText("start 0;collapse 0 true;end 0 0/100")
    }))

  it.effect("pixel mode keeps px sizes in px", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {
        sizes: ["200px", 1],
        panes: [{ defaultSize: "200px" }, { defaultSize: 1 }]
      })
      yield* play.mounted(MeasureSplitter, measure)
      yield* play.expect(handle).toHaveAttribute("aria-valuenow", "200")
      yield* play.fire(handle, "pointerdown", pointer(200))
      yield* play.fire(handle, "pointerup", pointer(260))
      yield* play.expect(sizes).toHaveText("260px/74")
    }))

  it.effect("redistribute nearest takes from panes beyond the neighbour", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {
        sizes: [20, 30, 50],
        panes: [{ defaultSize: 20 }, { defaultSize: 30, min: 20 }, { defaultSize: 50 }],
        redistribute: "nearest"
      })
      yield* play.mounted(MeasureSplitter, measure)
      yield* play.fire(Locator.attr("data-index", "0"), "pointerdown", pointer(200))
      yield* play.fire(Locator.attr("data-index", "0"), "pointerup", pointer(400))
      yield* play.expect(sizes).toHaveText("40/20/40")
    }))

  it.effect("redistribute equal spreads the change", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {
        sizes: [20, 40, 40],
        panes: [{ defaultSize: 20 }, { defaultSize: 40 }, { defaultSize: 40 }],
        redistribute: "equal"
      })
      yield* play.mounted(MeasureSplitter, measure)
      yield* play.fire(Locator.attr("data-index", "0"), "keydown", key("ArrowRight", true))
      yield* play.expect(sizes).toHaveText("30/35/35")
    }))

  it.effect("double click resets to the default ratio", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { sizes: [50, 50], panes: [{ defaultSize: 30 }, { defaultSize: 70 }] })
      yield* play.fire(handle, "dblclick", pointer(0))
      yield* play.expect(sizes).toHaveText("30/70")
    }))

  it.effect("a disabled handle ignores keys, presses and double clicks", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { ...twoPanes, disabled: true })
      yield* play.expect(handle).toHaveAttribute("aria-disabled", "true")
      yield* play.expect(handle).toHaveAttribute("tabindex", "-1")
      yield* play.fire(handle, "keydown", key("ArrowRight"))
      yield* play.expectIgnored()
      yield* play.fire(handle, "pointerdown", pointer(10))
      yield* play.expectIgnored()
      yield* play.fire(handle, "dblclick", pointer(10))
      yield* play.expectIgnored()
    }))

  it.effect("getHandleProps' onKeyDown and onDoubleClick run beside the handle's own", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, { sizes: [50, 50], panes: [{ defaultSize: 30 }, { defaultSize: 70 }], withCallbacks: true })
      yield* play.keydown(handle, "ArrowRight")
      yield* play.expect(sizes).toHaveText("51/49")
      yield* play.expect(log).toHaveText("key ArrowRight")
      yield* play.fire(handle, "dblclick", pointer(0))
      yield* play.expect(sizes).toHaveText("30/70")
      yield* play.expect(log).toHaveText("key ArrowRight;dblclick")
    }))
})

describe("Splitter math", () => {
  it("detects pixel mode", () => {
    assert.isFalse(detectPixelMode({ panels: [{ defaultSize: 30 }, { defaultSize: "70%" }] }))
    assert.isTrue(detectPixelMode({ panels: [{ defaultSize: 30, max: "2rem" }, { defaultSize: 70 }] }))
    assert.isTrue(detectPixelMode({ panels: [{ defaultSize: 30 }], sizes: ["10px"] }))
  })
  it("pane flex styles", () => {
    assert.deepStrictEqual(getPaneFlexStyle(30, false), { flexBasis: "30%" })
    assert.deepStrictEqual(getPaneFlexStyle("200px", true), { flexGrow: "0", flexShrink: "1", flexBasis: "200px" })
    assert.deepStrictEqual(getPaneFlexStyle(2, true), { flexGrow: "2", flexShrink: "1", flexBasis: "0" })
  })
  it("a redistribute function decides the sizes", () => {
    const panels = [{ defaultSize: 50, min: 0, max: 100, collapseThreshold: undefined, collapsible: undefined }]
    assert.deepStrictEqual(applySplitterConstraints([50, 50], [...panels, ...panels], 0, 10, () => [1, 99]), [1, 99])
  })
})
