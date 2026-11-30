import { RangeSlider as MRangeSlider, Slider as MSlider } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, expect, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { moveRangeThumb, RangeSlider, Slider, TrackSliderPointer } from "../src/components/Slider.ts"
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

describe("Slider behaviour", () => {
  const VolumeMessage = UiSchema.TaggedEnum({
    MovedVolume: { value: Schema.Number },
    SettledVolume: { value: Schema.Number }
  })
  const Volume = Html.component({
    name: "Volume",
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
          onChange: (value) => VolumeMessage.MovedVolume({ value }),
          onChangeEnd: (value) => VolumeMessage.SettledVolume({ value })
        }),
        h.output.children(`${model.volume}/${model.settled}`)
      )
  })
  const thumb = HtmlLocator.role("slider", { name: "Volume" })
  const output = Locator.tag("output")

  it.effect("arrow keys step the value and keyup settles it", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Volume, {})
      s.expectMount(TrackSliderPointer({ disabled: false }))
        .keydown(thumb, "ArrowRight")
        .expectDefaultPrevented()
        .expect(thumb).toHaveAttribute("aria-valuenow", "41")
        .expect(output).toHaveText("41/40")
        .fire(thumb, "keyup", { key: "ArrowRight" })
        .expect(output).toHaveText("41/41")
        .keydown(thumb, "End")
        .expect(output).toHaveText("100/41")
        .keydown(thumb, "ArrowDown")
        .expect(thumb).toHaveStyle({ "--slider-thumb-offset": "99%" })
    }))

  it.effect("a drag moves to the pointer and the release settles", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Volume, {})
      s.expectMount(TrackSliderPointer({ disabled: false }))
        .mounted(TrackSliderPointer, { index: 0, fraction: 0.734, end: false })
        .expect(output).toHaveText("73/40")
        .mounted(TrackSliderPointer, { index: 0, fraction: 0.8, end: true })
        .expect(output).toHaveText("73/80")
    }))
})

describe("RangeSlider behaviour", () => {
  const PriceMessage = UiSchema.TaggedEnum({ MovedPrice: { from: Schema.Number, to: Schema.Number } })
  const Price = Html.component({
    name: "Price",
    model: Schema.Struct({ from: Schema.Number, to: Schema.Number }),
    message: PriceMessage
  }).make({
    init: () => ({ from: 20, to: 60 }),
    update: ($, { from, to }) => $.evolve({ from, to }),
    view: (h, model) =>
      h.div.children(
        RangeSlider(h, {
          value: [model.from, model.to],
          thumbFromLabel: "From",
          thumbToLabel: "To",
          onChange: ([from, to]) => PriceMessage.MovedPrice({ from, to })
        }),
        h.output.children(`${model.from}-${model.to}`)
      )
  })
  const from = HtmlLocator.role("slider", { name: "From" })
  const to = HtmlLocator.role("slider", { name: "To" })

  it.effect("each thumb takes its own keys, and a drag moves the thumb it grabbed", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Price, {})
      s.expectMount(TrackSliderPointer({ disabled: false }))
        .keydown(to, "ArrowRight")
        .expect(Locator.tag("output")).toHaveText("20-61")
        .keydown(from, "ArrowLeft")
        .expect(Locator.tag("output")).toHaveText("19-61")
        .mounted(TrackSliderPointer, { index: 0, fraction: 0.58, end: false })
        .expect(Locator.tag("output")).toHaveText("58-68")
    }))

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
  })
})
