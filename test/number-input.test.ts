import { NumberInput as MNumberInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { decrementNumber, incrementNumber, NumberInput, parseNumberInput } from "../src/components/NumberInput.ts"
import { expectParity, m } from "./parity.ts"

describe("NumberInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value at max", { label: "Amount", value: 5, min: 0, max: 5 }],
    ["value at min", { value: 0, min: 0 }],
    ["decimal value", { value: 1.25, step: 0.05 }],
    ["string value", { value: "1." }],
    ["label description error required", { label: "Amount", description: "In EUR", error: "Too much", required: true }],
    ["disabled", { disabled: true, value: 3 }],
    ["read only hides controls", { readOnly: true, value: 3 }],
    ["hide controls", { hideControls: true }],
    ["size radius", { size: "lg", radius: "xl", value: 2 }],
    ["right section", { rightSection: "kg", rightSectionWidth: 40 }],
    ["classNames", { classNames: { controls: "cs", control: "c", input: "i", root: "r" }, className: "outer", mt: "xs" }],
    ["placeholder name", { placeholder: "Amount", name: "amount" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => NumberInput(h, { id: "n", ...props } as any), m(MNumberInput, { id: "n", ...props })))
  }
})

describe("NumberInput logic", () => {
  const options = {
    allowNegative: true,
    allowDecimal: true,
    allowLeadingZeros: true,
    clampBehavior: "blur" as const
  }
  it("parses typed text as Mantine's onChange value", () => {
    assert.strictEqual(parseNumberInput("12", options), 12)
    assert.strictEqual(parseNumberInput("1.", options), "1.")
    assert.strictEqual(parseNumberInput("0.10", options), "0.10")
    assert.strictEqual(parseNumberInput("-", options), "-")
    assert.strictEqual(parseNumberInput("", options), "")
    assert.strictEqual(parseNumberInput("1a2", options), 12)
    assert.strictEqual(parseNumberInput("-3", { ...options, allowNegative: false }), 3)
    assert.strictEqual(parseNumberInput("1.5", { ...options, allowDecimal: false }), 1)
    assert.strictEqual(parseNumberInput("1.234", { ...options, decimalScale: 2 }), 1.23)
    assert.strictEqual(parseNumberInput("12", { ...options, clampBehavior: "strict", max: 10 }), undefined)
  })
  it("steps with Mantine's precision and bounds", () => {
    const step = { step: 0.1, startValue: 0, allowNegative: true }
    assert.strictEqual(incrementNumber(0.2, step), 0.3)
    assert.strictEqual(incrementNumber("", { ...step, min: 5 }), 5)
    assert.strictEqual(incrementNumber(9.95, { ...step, max: 10 }), 10)
    assert.strictEqual(decrementNumber(0.3, step), 0.2)
    assert.strictEqual(decrementNumber(0, { ...step, allowNegative: false }), 0)
  })
})

describe("NumberInput behaviour", () => {
  const CartMessage = UiSchema.TaggedEnum({ UpdatedQuantity: { value: Schema.Union([Schema.Number, Schema.String]) } })
  const Cart = Html.component({
    name: "Cart",
    model: Schema.Struct({ quantity: Schema.Union([Schema.Number, Schema.String]) }),
    message: CartMessage
  }).make({
    init: () => ({ quantity: 1 as number | string }),
    update: (_, { value }) => ({ quantity: value }),
    view: (h, model) =>
      h.div.children(
        NumberInput(h, {
          label: "Quantity",
          value: model.quantity,
          min: 0,
          max: 3,
          onChange: (value) => CartMessage.UpdatedQuantity({ value })
        }),
        h.output.children(`${typeof model.quantity}:${model.quantity}`)
      )
  })
  const field = HtmlLocator.label("Quantity")
  const output = Locator.tag("output")
  const up = Locator.attr("data-direction", "up")
  const down = Locator.attr("data-direction", "down")

  it.effect("typing, arrow keys and the controls send the new value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Cart, {})
      s.type(field, "2")
        .expect(output).toHaveText("number:2")
        .keydown(field, "ArrowUp")
        .expect(output).toHaveText("number:3")
        .expect(up).toBeDisabled()
        .keydown(field, "ArrowDown")
        .expect(output).toHaveText("number:2")
        .fire(down, "pointerdown", { button: 0 })
        .expect(output).toHaveText("number:1")
        .type(field, "1.")
        .expect(output).toHaveText("string:1.")
        .expect(field).toHaveValue("1.")
        .type(field, "7")
        .blur(field)
        .expect(output).toHaveText("number:3")
    }))
})
