import { RangeSlider as MRangeSlider, Slider as MSlider } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { DirectionProvider } from "@effect/ui-kit"
import { Locator, TestHost } from "@effect/ui/testing"
import { describe, expect, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { moveRangeThumb, RangeSlider, Slider, SliderPointer, TrackSliderPointer } from "../src/components/Slider.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("Slider parity", () => {
  const marks = [{ value: 20, label: "20%" }, { value: 50 }, { value: 80, label: "80%" }]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value", { value: 40 }],
    ["clamped value", { value: 140 }],
    ["marks", { value: 50, marks }],
    ["inverted marks", { value: 50, marks, inverted: true }],
    ["sizes color radius", { value: 30, size: "xl", color: "grape", radius: "xs", thumbSize: 26 }],
    ["number size css color", { value: 30, size: 6, color: "#ff00aa" }],
    ["disabled", { value: 30, disabled: true, marks }],
    ["label always on", { value: 30, labelAlwaysOn: true }],
    ["label function", { value: 30, labelAlwaysOn: true, label: (v: number) => `${v} °C` }],
    ["label null", { value: 30, labelAlwaysOn: true, label: null }],
    ["min max step domain", { value: 2.5, min: 1, max: 5, step: 0.5, domain: [0, 10] }],
    ["scale", { value: 3, min: 0, max: 10, scale: (v: number) => v * 2, labelAlwaysOn: true }],
    ["name thumb label", { value: 10, name: "volume", thumbLabel: "Volume" }],
    ["style props", { value: 10, mt: "md", className: "extra", style: { width: "200px" } }],
    ["classNames", { value: 10, classNames: { thumb: "t", bar: "b", root: "r" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Slider(h, props as any), m(MSlider, { onChange: noop, ...props })))
  }
  it.effect("thumb children", () =>
    expectParity(
      (h) => Slider(h, { value: 10, thumbChildren: h.b("x") }),
      m(MSlider, { value: 10, onChange: noop, thumbChildren: m("b", null, "x") })
    ))
})

describe("RangeSlider parity", () => {
  const marks = [{ value: 10, label: "10" }, { value: 50 }, { value: 90, label: "90" }]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value", { value: [20, 60] }],
    ["marks", { value: [20, 60], marks }],
    ["inverted marks", { value: [20, 60], marks, inverted: true }],
    ["size color", { value: [20, 60], size: "lg", color: "red", radius: 2, thumbSize: 20 }],
    ["disabled", { value: [20, 60], disabled: true }],
    ["labels", { value: [20, 60], labelAlwaysOn: true, thumbFromLabel: "From", thumbToLabel: "To", name: "price" }],
    ["precision", { value: [0.25, 0.75], min: 0, max: 1, step: 0.05, labelAlwaysOn: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => RangeSlider(h, props as any), m(MRangeSlider, { onChange: noop, ...props })))
  }
})

describe("Slider Mantine 9 parity", () => {
  const marks = [{ value: 20, label: "20%" }, { value: 50, hidden: true }, { value: 80, label: "80%" }]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["vertical", { value: 30, orientation: "vertical" }],
    ["start point", { value: 30, startPointValue: 50, marks }],
    ["start point ignored when inverted", { value: 30, startPointValue: 50, inverted: true, marks }],
    ["thumb value text", { value: 30, thumbValueText: (v: number) => `${v} percent` }],
    ["thumb value text string", { value: 30, thumbValueText: "thirty" }],
    ["hidden mark", { value: 60, marks }],
    ["label transition", {
      value: 30,
      labelAlwaysOn: true,
      labelTransitionProps: { transition: "skew-up", duration: 150, timingFunction: "linear" }
    }],
    ["hidden input and thumb attributes", { value: 30, name: "v", hiddenInputProps: { form: "f" }, thumbProps: { title: "t" } }],
    ["restrict to marks", { value: 50, marks, restrictToMarks: true }],
    ["variant", { value: 10, variant: "x" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Slider(h, props as any), m(MSlider, { onChange: noop, ...props })))
  }
  it.effect("range vertical, thumb attributes, value text", () =>
    expectParity(
      (h) =>
        RangeSlider(h, {
          value: [20, 60],
          orientation: "vertical",
          thumbProps: (index) => ({ title: `t${index}` }),
          thumbValueText: (v) => `${v}!`,
          hiddenInputProps: { form: "f" },
          name: "r"
        }),
      m(MRangeSlider, {
        value: [20, 60],
        orientation: "vertical",
        thumbProps: (index: number) => ({ title: `t${index}` }),
        thumbValueText: (v: number) => `${v}!`,
        hiddenInputProps: { form: "f" },
        name: "r",
        onChange: noop
      })
    ))
  it.effect("range thumb children per thumb, domain, scale", () =>
    expectParity(
      (h) =>
        RangeSlider(h, {
          value: [2, 6],
          min: 0,
          max: 10,
          domain: [0, 20],
          scale: (v) => v * 10,
          labelAlwaysOn: true,
          thumbChildren: [h.b("a"), h.b("b")]
        }),
      m(MRangeSlider, {
        value: [2, 6],
        min: 0,
        max: 10,
        domain: [0, 20],
        scale: (v: number) => v * 10,
        labelAlwaysOn: true,
        thumbChildren: [m("b", { key: "a" }, "a"), m("b", { key: "b" }, "b")],
        onChange: noop
      })
    ))
})

const NoopHtmlHost = Layer.succeed(Html.Host, {
  focus: () => {},
  blur: () => {},
  scrollIntoView: () => {},
  measure: () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
  select: () => {},
  requestSubmit: () => false,
  showPicker: () => false
})

const VolumeMessage = UiSchema.TaggedEnum({
  MovedVolume: { value: Schema.Number },
  SettledVolume: { value: Schema.Number }
})
const Volume = Html.component({
  name: "Volume",
  props: Schema.Struct({ restrict: Schema.Boolean, disabled: Schema.Boolean }),
  model: Schema.Struct({ volume: Schema.Number, settled: Schema.Number }),
  message: VolumeMessage
}).make({
  init: () => ({ volume: 40, settled: 40 }),
  update: {
    MovedVolume: ($, { value }) => $.evolve({ volume: value }),
    SettledVolume: ($, { value }) => $.evolve({ settled: value })
  },
  view: (h, model) =>
    h.div.children(
      Slider(h, {
        value: model.volume,
        thumbLabel: "Volume",
        disabled: h.props.disabled,
        marks: h.props.restrict ? [{ value: 0 }, { value: 50 }, { value: 100 }] : [],
        restrictToMarks: h.props.restrict,
        label: (v) => `${v}%`,
        onChange: (value) => VolumeMessage.MovedVolume({ value }),
        onChangeEnd: (value) => VolumeMessage.SettledVolume({ value })
      }),
      h.output.children(`${model.volume}/${model.settled}`)
    )
})
const thumb = HtmlLocator.role("slider", { name: "Volume" })
const output = Locator.tag("output")
const track = Locator.className("mantine-Slider-trackContainer")
const label = Locator.className("mantine-Slider-label")

it.layer(Layer.mergeAll(TestHost.layer(), NoopHtmlHost), { buildPerTest: true })("Slider behaviour", (it) => {
  it.effect("arrow keys step the value and settle it at once; Home and End jump", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Volume, { restrict: false, disabled: false })
      yield* play.keydown(thumb, "ArrowRight")
      yield* play.expect(thumb).toHaveAttribute("aria-valuenow", "41")
      yield* play.expect(output).toHaveText("41/41")
      yield* play.keydown(thumb, "End")
      yield* play.expect(output).toHaveText("100/100")
      yield* play.keydown(thumb, "ArrowDown")
      yield* play.expect(thumb).toHaveStyle({ "--slider-thumb-offset": "99%" })
      yield* play.keydown(thumb, "Home")
      yield* play.expect(output).toHaveText("0/0")
      yield* play.keydown(thumb, "ArrowLeft")
      yield* play.expect(output).toHaveText("0/0")
    }))

  it.effect("a drag moves to the pointer, shows the label, and the release settles", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Volume, { restrict: false, disabled: false })
      yield* play.expect(label).toBeAbsent()
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.PressedTrack({ x: 0.734, along: 0.734, thumb: -1 }))
      // As `useMove`, the press only starts the drag; its frame brings the value.
      yield* play.expect(output).toHaveText("40/40")
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.734 }))
      yield* play.expect(output).toHaveText("73/40")
      yield* play.expect(thumb).toHaveAttribute("data-dragging", "true")
      yield* play.expect(label).toHaveText("73%")
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.8 }))
      yield* play.expect(output).toHaveText("80/40")
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.ReleasedPointer({}))
      yield* play.expect(output).toHaveText("80/40")
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.EndedScrub())
      yield* play.expect(output).toHaveText("80/80")
      yield* play.expect(thumb).toHaveAttribute("data-dragging", false)
      yield* play.expect(label).toBeAbsent()
    }))

  it.effect("the label shows while the track is hovered or the thumb has focus", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Volume, { restrict: false, disabled: false })
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.EnteredTrack())
      yield* play.expect(label).toHaveText("40%")
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.LeftTrack())
      yield* play.expect(label).toBeAbsent()
      yield* play.focus(thumb)
      yield* play.expect(label).toHaveText("40%")
      yield* play.blur(thumb)
      yield* play.expect(label).toBeAbsent()
    }))

  it.effect("restrictToMarks: keys move between marks, a drag snaps to the closest", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Volume, { restrict: true, disabled: false })
      yield* play.keydown(thumb, "ArrowRight")
      yield* play.expect(output).toHaveText("50/50")
      yield* play.keydown(thumb, "ArrowRight")
      yield* play.expect(output).toHaveText("100/100")
      yield* play.keydown(thumb, "Home")
      yield* play.expect(output).toHaveText("0/0")
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.PressedTrack({ x: 0.3, along: 0.3, thumb: -1 }))
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.3 }))
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.ReleasedPointer({}))
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.EndedScrub())
      yield* play.expect(output).toHaveText("50/50")
    }))

  it.effect("disabled ignores keys and the pointer", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Volume, { restrict: false, disabled: true })
      yield* play.expect(thumb).toHaveAttribute("tabindex", "-1")
      yield* play.keydown(thumb, "ArrowRight")
      yield* play.expectIgnored()
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.PressedTrack({ x: 0.9, along: 0.9, thumb: -1 }))
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.9 }))
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.ReleasedPointer({}))
      yield* play.mounted(track, TrackSliderPointer, SliderPointer.EndedScrub())
      yield* play.expect(output).toHaveText("40/40")
    }))
})

const RtlVolume = Html.component({
  name: "RtlVolume",
  model: Schema.Struct({ volume: Schema.Number }),
  message: VolumeMessage
}).make({
  init: () => ({ volume: 40 }),
  update: {
    MovedVolume: ($, { value }) => $.evolve({ volume: value }),
    SettledVolume: ($) => $.model
  },
  view: (h, model) =>
    DirectionProvider(h, {
      props: { direction: "rtl" },
      view: () =>
        h.div.attr("dir", "rtl").children(
          Slider(h, {
            value: model.volume,
            thumbLabel: "Volume",
            onChange: (value) => VolumeMessage.MovedVolume({ value })
          }),
          h.output.children(`${model.volume}`)
        )
    })
})

it.layer(Layer.mergeAll(TestHost.layer(), NoopHtmlHost), { buildPerTest: true })("Slider right to left", (it) => {
  it.effect("Left and Right swap under an rtl DirectionProvider", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(RtlVolume, {})
      yield* play.keydown(thumb, "ArrowLeft")
      yield* play.expect(output).toHaveText("41")
      yield* play.keydown(thumb, "ArrowRight")
      yield* play.expect(output).toHaveText("40")
      yield* play.keydown(thumb, "ArrowUp")
      yield* play.expect(output).toHaveText("41")
      yield* play.expect(track).toExist()
    }))
})

const PriceMessage = UiSchema.TaggedEnum({
  MovedPrice: { from: Schema.Number, to: Schema.Number },
  SettledPrice: { from: Schema.Number, to: Schema.Number }
})
const Price = Html.component({
  name: "Price",
  model: Schema.Struct({ from: Schema.Number, to: Schema.Number, settled: Schema.String }),
  message: PriceMessage
}).make({
  init: () => ({ from: 20, to: 60, settled: "" }),
  update: {
    MovedPrice: ($, { from, to }) => $.evolve({ from, to }),
    SettledPrice: ($, { from, to }) => $.evolve({ settled: `${from}-${to}` })
  },
  view: (h, model) =>
    h.div.children(
      RangeSlider(h, {
        value: [model.from, model.to],
        thumbFromLabel: "From",
        thumbToLabel: "To",
        onChange: ([from, to]) => PriceMessage.MovedPrice({ from, to }),
        onChangeEnd: ([from, to]) => PriceMessage.SettledPrice({ from, to })
      }),
      h.output.children(`${model.from}-${model.to}|${model.settled}`)
    )
})
const from = HtmlLocator.role("slider", { name: "From" })
const to = HtmlLocator.role("slider", { name: "To" })
const rangeTrack = Locator.className("mantine-RangeSlider-trackContainer")
const rangeLabel = Locator.className("mantine-RangeSlider-label")

it.layer(Layer.mergeAll(TestHost.layer(), NoopHtmlHost), { buildPerTest: true })("RangeSlider behaviour", (it) => {
  it.effect("the focused thumb takes the arrow keys, and each key settles", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Price, {})
      yield* play.focus(to)
      yield* play.expect(Locator.and(rangeLabel, Locator.text("60"))).toExist()
      yield* play.keydown(to, "ArrowRight")
      yield* play.expect(output).toHaveText("20-61|20-61")
      yield* play.focus(from)
      yield* play.keydown(from, "ArrowLeft")
      yield* play.expect(output).toHaveText("19-61|19-61")
    }))

  it.effect("a press takes the nearest thumb, or the thumb pressed, and the release settles", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Price, {})
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.PressedTrack({ x: 0.7, along: 0.7, thumb: -1 }))
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.7 }))
      yield* play.expect(output).toHaveText("20-70|")
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.75 }))
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.ReleasedPointer({ onTrack: true }))
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.EndedScrub())
      yield* play.expect(output).toHaveText("20-75|20-75")
      // Pressing the "From" thumb moves it even when the "To" one is nearer; minRange pushes.
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.PressedTrack({ x: 0.7, along: 0.7, thumb: 0 }))
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.7 }))
      yield* play.expect(output).toHaveText("70-80|20-75")
      yield* play.expect(Locator.and(rangeLabel, Locator.text("70"))).toExist()
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.ReleasedPointer({ onTrack: true }))
      // The release on the track forgets the thumb: a late frame moves nothing.
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.MovedPointer({ x: 0.2 }))
      yield* play.mounted(rangeTrack, TrackSliderPointer, SliderPointer.EndedScrub())
      yield* play.expect(output).toHaveText("70-80|70-80")
    }))
})

describe("RangeSlider rules", () => {
  it("keeps minRange and pushes the other thumb, as Mantine", () => {
    const rules = {
      min: 0,
      max: 100,
      minRange: 10,
      maxRange: Infinity,
      pushOnOverlap: true,
      precision: 0,
      marks: [],
      restrictToMarks: false
    }
    expect(moveRangeThumb([20, 60], 55, 0, rules)).toEqual([55, 65])
    expect(moveRangeThumb([20, 60], 25, 1, rules)).toEqual([15, 25])
    expect(moveRangeThumb([20, 60], 55, 0, { ...rules, pushOnOverlap: false })).toEqual([20, 60])
    expect(moveRangeThumb([20, 60], 95, 0, rules)).toEqual([20, 100])
    expect(moveRangeThumb([20, 60], 10, 0, { ...rules, maxRange: 30 })).toEqual([10, 40])
    expect(moveRangeThumb([20, 60], 50, 1, { ...rules, marks: [20, 50, 80], restrictToMarks: true })).toEqual([20, 50])
    expect(moveRangeThumb([20, 50], 20, 1, { ...rules, marks: [20, 50, 80], restrictToMarks: true })).toEqual([20, 50])
    expect(moveRangeThumb([50, 80], 50, 1, { ...rules, marks: [20, 50, 80], restrictToMarks: true })).toEqual([20, 50])
  })
})
