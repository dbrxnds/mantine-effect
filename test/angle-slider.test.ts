import { AngleSlider as MAngleSlider } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  AngleSlider,
  angleAfterKey,
  AngleSliderReport,
  getAngle,
  normalizeRadialValue,
  TrackAngleSlider
} from "../src/components/AngleSlider.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("AngleSlider parity", () => {
  const marks = [{ value: 0, label: "N" }, { value: 90 }, { value: 180, label: "S" }, { value: 270 }]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value", { value: 45 }],
    ["size thumb size", { value: 45, size: 120, thumbSize: 10 }],
    ["string size", { value: 45, size: "md" }],
    ["marks", { value: 90, marks }],
    ["no label", { value: 10, withLabel: false }],
    ["format label", { value: 10, formatLabel: (v: number) => `${v}°` }],
    ["disabled", { value: 10, disabled: true }],
    ["name, aria-label, tabIndex", { value: 10, name: "angle", "aria-label": "Angle", tabIndex: 3 }],
    ["hidden input props", { value: 10, name: "angle", hiddenInputProps: { form: "f" } }],
    ["style props", { value: 10, mt: "md", className: "x", classNames: { thumb: "t" }, styles: { label: { color: "red" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => AngleSlider(h, props as any), m(MAngleSlider, { onChange: noop, ...props })))
  }
})

describe("AngleSlider math", () => {
  it("normalizeRadialValue and getAngle are Mantine's", () => {
    assert.strictEqual(normalizeRadialValue(361, 1), 0)
    assert.strictEqual(normalizeRadialValue(44.6, 1), 45)
    assert.strictEqual(normalizeRadialValue(44.6, 0.5), 44.5)
    assert.strictEqual(normalizeRadialValue(359.6, 1), 0)
    const rect = { left: 0, top: 0, width: 100, height: 100 }
    assert.strictEqual(Math.round(getAngle([50, 0], rect)), 0)
    assert.strictEqual(Math.round(getAngle([100, 50], rect)), 90)
    assert.strictEqual(Math.round(getAngle([50, 100], rect)), 180)
    assert.strictEqual(Math.round(getAngle([0, 50], rect)), 270)
  })

  it("angleAfterKey: steps, wraps, Home/End, marks", () => {
    assert.strictEqual(angleAfterKey("ArrowRight", 10, { step: 5 }), 15)
    assert.strictEqual(angleAfterKey("ArrowDown", 0, { step: 5 }), 359)
    assert.strictEqual(angleAfterKey("ArrowUp", 359, { step: 5 }), 0)
    assert.strictEqual(angleAfterKey("Home", 120, { step: 5 }), 0)
    assert.strictEqual(angleAfterKey("End", 120, { step: 5 }), 359)
    assert.strictEqual(angleAfterKey("Tab", 120, { step: 5 }), 120)
    const marks = [{ value: 0 }, { value: 90 }, { value: 180 }]
    assert.strictEqual(angleAfterKey("ArrowRight", 90, { step: 1, marks, restrictToMarks: true }), 180)
    assert.strictEqual(angleAfterKey("ArrowLeft", 0, { step: 1, marks, restrictToMarks: true }), 180)
    assert.strictEqual(angleAfterKey("ArrowRight", 100, { step: 1, marks, restrictToMarks: true }), 90)
  })
})

const DialMessage = UiSchema.TaggedEnum({
  TurnedDial: { angle: Schema.Number },
  SettledDial: { angle: Schema.Number },
  StartedTurn: {},
  EndedTurn: {}
})
const Dial = Html.component({
  name: "Dial",
  props: Schema.Struct({ disabled: Schema.Boolean, restrict: Schema.Boolean }),
  model: Schema.Struct({ angle: Schema.Number, log: Schema.Array(Schema.String) }),
  message: DialMessage
}).make({
  init: () => ({ angle: 30, log: [] }),
  update: ($, message) =>
    DialMessage.match(message, {
      TurnedDial: ({ angle }) => $.evolve({ angle, log: (log) => [...log, `turn ${angle}`] }),
      SettledDial: ({ angle }) => $.evolve({ log: (log) => [...log, `end ${angle}`] }),
      StartedTurn: () => $.evolve({ log: (log) => [...log, "start"] }),
      EndedTurn: () => $.evolve({ log: (log) => [...log, "stop"] })
    }),
  view: (h, model) =>
    h.div.children(
      AngleSlider(h, {
        value: model.angle,
        "aria-label": "Angle",
        disabled: h.props.disabled,
        marks: [{ value: 0 }, { value: 90 }, { value: 180 }, { value: 270 }],
        restrictToMarks: h.props.restrict,
        onChange: (angle) => DialMessage.TurnedDial({ angle }),
        onChangeEnd: (angle) => DialMessage.SettledDial({ angle }),
        onScrubStart: DialMessage.StartedTurn(),
        onScrubEnd: DialMessage.EndedTurn()
      }),
      h.output.children(model.log.join(","))
    )
})
const root = Locator.className("mantine-AngleSlider-root")
const thumb = HtmlLocator.role("slider", { name: "Angle" })
const output = Locator.tag("output")

it.layer(TestHost.layer(), { buildPerTest: true })("AngleSlider behaviour", (it) => {
  it.effect("a drag reports its start, each angle, the end and its stop, in Mantine's order", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Dial, { disabled: false, restrict: false })
      yield* play.expectMount(
        TrackAngleSlider({
          value: 30,
          step: 1,
          marks: [{ value: 0 }, { value: 90 }, { value: 180 }, { value: 270 }],
          restrictToMarks: false,
          disabled: false
        })
      )
      for (
        const report of [
          AngleSliderReport.StartedScrub(),
          AngleSliderReport.Moved({ value: 45 }),
          AngleSliderReport.Moved({ value: 60 }),
          AngleSliderReport.Ended({ value: 60 }),
          AngleSliderReport.EndedScrub()
        ]
      ) yield* play.mounted(root, TrackAngleSlider, report)
      yield* play.expect(output).toHaveText("start,turn 45,turn 60,end 60,stop")
      yield* play.expect(thumb).toHaveAttributes({ "aria-valuenow": "60", style: /rotate\(60deg\)/ })
      yield* play.expect(Locator.className("mantine-AngleSlider-label")).toHaveText("60")
    }))

  it.effect("restrictToMarks snaps the move but not the end, as Mantine; disabled sends only the end", () =>
    Effect.gen(function*() {
      const restricted = yield* HtmlPlay.make(Dial, { disabled: false, restrict: true })
      yield* restricted.mounted(root, TrackAngleSlider, AngleSliderReport.Moved({ value: 100 }))
      yield* restricted.mounted(root, TrackAngleSlider, AngleSliderReport.Ended({ value: 100 }))
      yield* restricted.expect(output).toHaveText("turn 90,end 100")
    }))

  it.effect("disabled: no moves, the end still reported (useRadialMove calls onChangeEnd)", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Dial, { disabled: true, restrict: false })
      yield* play.expect(thumb).toHaveAttributes({ tabindex: "-1", "aria-disabled": "true" })
      yield* play.mounted(root, TrackAngleSlider, AngleSliderReport.Moved({ value: 100 }))
      yield* play.mounted(root, TrackAngleSlider, AngleSliderReport.Ended({ value: 100 }))
      yield* play.expect(output).toHaveText("end 100")
    }))
})
