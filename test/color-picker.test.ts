import { AlphaSlider as MAlphaSlider, ColorPicker as MColorPicker, HueSlider as MHueSlider } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { TestClock } from "effect/testing"
import {
  AlphaSlider,
  ColorMoveReport,
  ColorPicker,
  convertHsvaTo,
  HueSlider,
  isColorValid,
  parseColor,
  TrackColorMove
} from "../src/components/ColorPicker.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("ColorPicker parity", () => {
  const swatches = ["#2e2e2e", "#868e96", "#fa5252", "#e64980", "#fab005"]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["hex value", { value: "#fa5252" }],
    ["rgba", { format: "rgba", value: "rgba(34, 139, 230, 0.5)" }],
    ["hsla", { format: "hsla", value: "hsla(200, 50%, 40%, 0.3)" }],
    ["hexa", { format: "hexa", value: "#ff000080" }],
    ["hsl", { format: "hsl", value: "hsl(120, 60%, 40%)" }],
    ["rgb", { format: "rgb", value: "rgb(10, 20, 30)" }],
    ["swatches", { value: "#fa5252", swatches }],
    ["swatches only", { value: "#fab005", swatches, withPicker: false, swatchesPerRow: 5 }],
    ["sizes", { size: "xl", value: "#123456" }],
    ["full width, not focusable, labels", {
      fullWidth: true,
      focusable: false,
      saturationLabel: "Saturation",
      hueLabel: "Hue",
      alphaLabel: "Alpha",
      format: "rgba",
      value: "rgba(0, 0, 0, 1)"
    }],
    ["name", { name: "color", value: "#ffffff", hiddenInputProps: { form: "f" } }],
    ["style props", { mt: "md", className: "x", classNames: { thumb: "t", swatch: "s" }, swatches: ["#000"] }],
    ["invalid value", { value: "nope" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => ColorPicker(h, props as any), m(MColorPicker, { onChange: noop, ...props })))
  }
  it.effect("as ColorInput draws it", () =>
    expectParity(
      (h) =>
        ColorPicker(h, {
          staticSelector: "ColorInput",
          focusable: false,
          size: "sm",
          format: "rgba",
          value: "rgba(10, 20, 30, 0.4)",
          swatches: ["#fff"],
          classNames: { saturation: "sat" }
        }),
      m(MColorPicker, {
        __staticSelector: "ColorInput",
        focusable: false,
        size: "sm",
        format: "rgba",
        value: "rgba(10, 20, 30, 0.4)",
        swatches: ["#fff"],
        classNames: { saturation: "sat" },
        onChange: noop
      })
    ))
  it.effect("HueSlider", () =>
    expectParity(
      (h) => HueSlider(h, { value: 120, "aria-label": "Hue", className: "x", size: "sm" }),
      m(MHueSlider, { value: 120, "aria-label": "Hue", className: "x", size: "sm", onChange: noop })
    ))
  it.effect("AlphaSlider", () =>
    expectParity(
      (h) => AlphaSlider(h, { value: 0.4, color: "#fa5252", focusable: false }),
      m(MAlphaSlider, { value: 0.4, color: "#fa5252", focusable: false, onChange: noop })
    ))
})

describe("Color converters", () => {
  it("parse and convert as Mantine", () => {
    assert.deepStrictEqual(parseColor("#ff0000"), { h: 0, s: 100, v: 100, a: 1 })
    assert.deepStrictEqual(parseColor("transparent"), { h: 0, s: 0, v: 0, a: 0 })
    assert.strictEqual(convertHsvaTo("rgba", parseColor("hsla(200, 50%, 40%, 0.3)")), "rgba(51, 119, 153, 0.3)")
    assert.strictEqual(convertHsvaTo("hexa", parseColor("#ff000080")), "#ff000080")
    assert.strictEqual(convertHsvaTo("hsl", parseColor("#228be6")), "hsl(208, 80%, 52%)")
    assert.strictEqual(convertHsvaTo("unknown", parseColor("#fff")), "#ffffff")
    assert.isTrue(isColorValid("rgba(1, 2, 3, 0.5)"))
    assert.isFalse(isColorValid("rgba(1, 2)"))
  })
})

const PickerMessage = UiSchema.TaggedEnum({
  PickedColor: { color: Schema.String },
  SettledColor: { color: Schema.String },
  ClickedSwatch: { color: Schema.String },
  ClickedFormat: {}
})
const Picker = Html.component({
  name: "Picker",
  props: Schema.Struct({ accept: Schema.Boolean }),
  model: Schema.Struct({ color: Schema.String, rgba: Schema.Boolean, log: Schema.Array(Schema.String) }),
  message: PickerMessage
}).make({
  init: () => ({ color: "#ff0000", rgba: false, log: [] }),
  update: ($, message) =>
    PickerMessage.match(message, {
      PickedColor: ({ color }) =>
        $.evolve({ color: (c) => $.props.accept ? color : c, log: (log) => [...log, `change ${color}`] }),
      SettledColor: ({ color }) => $.evolve({ log: (log) => [...log, `end ${color}`] }),
      ClickedSwatch: ({ color }) => $.evolve({ log: (log) => [...log, `swatch ${color}`] }),
      ClickedFormat: () => $.evolve({ rgba: true })
    }),
  view: (h, model) =>
    h.div.children(
      ColorPicker(h, {
        value: model.color,
        format: model.rgba ? "rgba" : "hex",
        swatches: ["#00ff00"],
        saturationLabel: "Saturation",
        hueLabel: "Hue",
        onChange: (color) => PickerMessage.PickedColor({ color }),
        onChangeEnd: (color) => PickerMessage.SettledColor({ color }),
        onColorSwatchClick: (color) => PickerMessage.ClickedSwatch({ color })
      }),
      h.button.on("click", PickerMessage.ClickedFormat()).children("RGBA"),
      h.output.children(model.log.join(","))
    )
})
const saturation = HtmlLocator.role("slider", { name: "Saturation" })
const hue = HtmlLocator.role("slider", { name: "Hue" })
const output = Locator.tag("output")

it.layer(TestHost.layer(), { buildPerTest: true })("ColorPicker behaviour", (it) => {
  it.effect("moving the saturation and the hue sends colors, the end its color", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, { accept: true })
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.StartedScrub())
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.Moved({ x: 0.5, y: 0.5 }))
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.Ended({ x: 0.5, y: 0.5 }))
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.StoppedScrub())
      yield* play.expect(output).toHaveText("change #804040,end #804040")
      yield* play.expect(saturation).toHaveAttribute("aria-valuenow", "0.5")
      yield* play.mounted(hue, TrackColorMove, ColorMoveReport.Moved({ x: 1 / 3, y: 0 }))
      yield* play.expect(output).toHaveText(/change #408040$/)
      yield* play.expect(hue).toHaveAttribute("aria-valuenow", "120")
    }))

  it.effect("keeps the hue of a gray, and ignores the value while dragging", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, { accept: true })
      yield* play.mounted(hue, TrackColorMove, ColorMoveReport.Moved({ x: 0.5, y: 0 }))
      // Saturation 0: a gray, whose hue the parsed state keeps.
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.StartedScrub())
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.Moved({ x: 0, y: 0.5 }))
      yield* play.expect(hue).toHaveAttribute("aria-valuenow", "180")
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.Ended({ x: 0, y: 0.5 }))
      yield* play.mounted(saturation, TrackColorMove, ColorMoveReport.StoppedScrub())
      yield* TestClock.adjust("200 millis")
      yield* play.expect(hue).toHaveAttribute("aria-valuenow", "180")
    }))

  it.effect("a swatch sends its color, then onColorSwatchClick and onChangeEnd", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, { accept: true })
      yield* play.click(HtmlLocator.role("button", { name: "#00ff00" }))
      yield* play.expect(output).toHaveText("change #00ff00,swatch #00ff00,end #00ff00")
      yield* play.expect(hue).toHaveAttribute("aria-valuenow", "120")
    }))

  it.effect("a new format sends the color converted", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Picker, { accept: true })
      yield* play.click("RGBA")
      yield* play.expect(output).toHaveText("change rgba(255, 0, 0, 1)")
      yield* play.expect(HtmlLocator.role("slider", { name: /^$/ })).toExist()
    }))
})
