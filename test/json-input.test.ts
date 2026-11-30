import { JsonInput as MJsonInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { JsonInput, validateJson } from "../src/components/JsonInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("JsonInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label value", { label: "Config", value: "{\"a\":1}", onChange: noop }],
    // Mantine checks the first value: invalid text shows the validation error at once.
    ["invalid value shows the validation error", { label: "Config", value: "{a", validationError: "Invalid JSON", onChange: noop }],
    ["invalid value without a message", { label: "Config", value: "{a", onChange: noop }],
    ["error", { label: "Config", error: "Server error", value: "{}", onChange: noop }],
    ["description required placeholder", { label: "Config", description: "JSON", required: true, placeholder: "{}" }],
    ["sizes", { size: "lg", radius: "md", variant: "filled" }],
    ["autosize", { autosize: true, minRows: 4, maxRows: 10 }],
    ["rows resize", { rows: 8, resize: "vertical" }],
    ["readOnly disabled", { readOnly: true, disabled: true }],
    ["style props", { mt: "md", className: "j", classNames: { input: "ji" } }],
    ["responsive style props", { mt: { base: "xs", md: "xl" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => JsonInput(h, { id: "j", ...props } as any), m(MJsonInput, { id: "j", ...props })))
  }
})

describe("JsonInput logic", () => {
  it("validateJson", () => {
    assert.isTrue(validateJson(""))
    assert.isTrue(validateJson("   "))
    assert.isTrue(validateJson("{\"a\":[1,2]}"))
    assert.isFalse(validateJson("{a:1}"))
    assert.isTrue(validateJson("x", (text) => text))
  })
})

const ConfigMessage = UiSchema.TaggedEnum({
  UpdatedConfig: { value: Schema.String },
  FocusedConfig: {},
  BlurredConfig: {}
})
const ConfigForm = Html.component({
  name: "ConfigForm",
  model: Schema.Struct({ config: Schema.String, log: Schema.String }),
  message: ConfigMessage
}).make({
  init: () => ({ config: "", log: "" }),
  update: ($, message) =>
    ConfigMessage.match(message, {
      UpdatedConfig: ({ value }) => ({ ...$.model, config: value, log: $.model.log + "change;" }),
      FocusedConfig: () => ({ ...$.model, log: $.model.log + "focus;" }),
      BlurredConfig: () => ({ ...$.model, log: $.model.log + "blur;" })
    }),
  view: (h, model) =>
    h.div.children(
      JsonInput(h, {
        label: "Config",
        value: model.config,
        formatOnBlur: true,
        validationError: "Invalid JSON",
        onChange: (value) => ConfigMessage.UpdatedConfig({ value }),
        onFocus: ConfigMessage.FocusedConfig(),
        onBlur: ConfigMessage.BlurredConfig()
      }),
      h.output.children(model.log)
    )
})
const field = HtmlLocator.label("Config")
const error = Locator.text("Invalid JSON")

it.layer(TestHost.layer(), { buildPerTest: true })("JsonInput behaviour", (it) => {
  it.effect("invalid text shows the validation error once the field is left, until it's focused again", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(ConfigForm, {})
      yield* play.focus(field)
      yield* play.type(field, "{a")
      yield* play.expect(error).toBeAbsent()
      yield* play.blur(field)
      yield* play.expect(error).toExist()
      yield* play.expect(field).toHaveAttribute("aria-invalid", "true")
      yield* play.focus(field)
      yield* play.expect(error).toBeAbsent()
      yield* play.expect(Locator.tag("output")).toHaveText("focus;change;blur;focus;")
    }))

  it.effect("valid text is formatted on blur", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(ConfigForm, {})
      yield* play.focus(field)
      yield* play.type(field, "{\"a\":1,\"b\":[1,2]}")
      yield* play.blur(field)
      yield* play.expect(field).toHaveValue("{\n  \"a\": 1,\n  \"b\": [\n    1,\n    2\n  ]\n}")
      yield* play.expect(error).toBeAbsent()
      yield* play.expect(Locator.tag("output")).toHaveText("focus;change;blur;change;")
      yield* play.expect(field).toHaveAttribute("data-monospace", "true")
    }))
})
