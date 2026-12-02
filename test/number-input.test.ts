// @vitest-environment happy-dom
import { NumberInput as MNumberInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createRequire } from "node:module"
import {
  blurNumberInput,
  decrementNumber,
  findChangeRange,
  formatNumberInputValue,
  getCaretPosition,
  incrementNumber,
  normalizePastedValue,
  NumberInput,
  numericFormatter,
  parseNumberInput,
  removeNumericFormat,
  roundToPrecision,
  toNumericString,
  TrackNumberInput
} from "../src/components/NumberInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

// react-number-format, the library Mantine's NumberInput formats with, from
// @mantine/core's own dependencies: the port's formatting is checked against it.
const requireFromProject = createRequire(import.meta.url)
const rnf = createRequire(requireFromProject.resolve("@mantine/core"))("react-number-format") as {
  readonly numericFormatter: (value: string, props: object) => string
  readonly removeNumericFormat: (value: string, meta: object, props: object) => string
}
const rnfFormat = rnf.numericFormatter
const rnfRemove = rnf.removeNumericFormat

describe("NumberInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value at max", { label: "Amount", value: 5, min: 0, max: 5 }],
    ["value at min", { value: 0, min: 0 }],
    ["decimal value", { value: 1.25, step: 0.05 }],
    ["string value", { value: "1." }],
    ["label description error required", { label: "Amount", description: "In EUR", error: "Too much", required: true }],
    ["success", { label: "Amount", success: "Fine" }],
    ["disabled", { disabled: true, value: 3 }],
    ["read only hides controls", { readOnly: true, value: 3 }],
    ["hide controls", { hideControls: true }],
    ["size radius", { size: "lg", radius: "xl", value: 2 }],
    ["xs filled", { size: "xs", variant: "filled" }],
    ["right section", { rightSection: "kg", rightSectionWidth: 40 }],
    ["right section pointer events", { rightSectionPointerEvents: "all" }],
    ["left section", { leftSection: "$" }],
    ["classNames", { classNames: { controls: "cs", control: "c", input: "i", root: "r" }, className: "outer", mt: "xs" }],
    ["responsive style props", { mt: { base: "xs", md: "lg" }, w: { base: 100, sm: 200 } }],
    ["placeholder name", { placeholder: "Amount", name: "amount" }],
    ["thousand separator", { value: 1234567.891, thousandSeparator: "," }],
    ["thousand separator true, lakh", { value: 12345678, thousandSeparator: true, thousandsGroupStyle: "lakh" }],
    ["wan", { value: 123456789, thousandSeparator: " ", thousandsGroupStyle: "wan" }],
    ["prefix suffix", { value: 42, prefix: "$ ", suffix: " USD" }],
    ["decimal separator", { value: 1234.5, decimalSeparator: ",", thousandSeparator: "." }],
    ["decimal scale rounds", { value: 1.23456, decimalScale: 2 }],
    ["fixed decimal scale", { value: 5, decimalScale: 2, fixedDecimalScale: true }],
    ["no decimals", { value: 3.7, allowDecimal: false }],
    ["negative with prefix", { value: -12, prefix: "$" }],
    ["string with formatting", { value: "1,234", thousandSeparator: "," }],
    ["exponent", { value: 1e-7 }],
    ["huge value hides controls", { value: Number.MAX_SAFE_INTEGER }],
    ["inputMode", { inputMode: "numeric" }],
    ["bigint", { value: BigInt("9007199254740993"), min: BigInt(0), max: BigInt("9007199254740999") }],
    ["bigint at max", { value: BigInt(10), max: BigInt(10) }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => NumberInput(h, { id: "n", ...props } as any), m(MNumberInput, { id: "n", ...props })))
  }
})

describe("NumericFormat port", () => {
  const formats: ReadonlyArray<Record<string, unknown>> = [
    {},
    { thousandSeparator: "," },
    { thousandSeparator: ".", decimalSeparator: "," },
    { thousandSeparator: true, thousandsGroupStyle: "lakh" },
    { thousandSeparator: " ", thousandsGroupStyle: "wan" },
    { prefix: "$", suffix: " kg" },
    { decimalScale: 2 },
    { decimalScale: 2, fixedDecimalScale: true },
    { decimalScale: 0 },
    { allowNegative: false },
    { prefix: "€", thousandSeparator: ",", decimalScale: 3, fixedDecimalScale: true }
  ]
  const numbers = ["", "-", "0", "1", "-1", "12", "1234", "1234567.891", "-9876.5", "0.001", "1.", "00012", "1.10"]
  it("formats as react-number-format", () => {
    for (const format of formats) {
      for (const value of numbers) {
        assert.strictEqual(numericFormatter(value, format as any), rnfFormat(value, format as any), `${JSON.stringify(format)} ${value}`)
      }
    }
  })
  it("removes formatting as react-number-format", () => {
    const typed: ReadonlyArray<[string, string]> = [
      ["", "1"],
      ["1", "12"],
      ["1,234", "1,2345"],
      ["1,234", "1,24"],
      ["$1", "$12"],
      ["$12 kg", "$123 kg"],
      ["12", "12,"],
      ["12", "12."],
      ["1.5", "15"],
      ["-1", "1"],
      ["1", "-1"],
      ["1", "--1"],
      ["1,234.5", "1,234.56"],
      ["abc", "abc1"]
    ]
    for (const format of formats) {
      for (const [before, after] of typed) {
        const meta = { ...findChangeRange(before, after), lastValue: before }
        assert.strictEqual(
          removeNumericFormat(after, meta, format as any),
          rnfRemove(after, meta as any, format as any),
          `${JSON.stringify(format)} ${before} -> ${after}`
        )
      }
    }
  })
  it("writes numbers without exponents and rounds as react-number-format", () => {
    assert.strictEqual(toNumericString(1e-7), "0.0000001")
    assert.strictEqual(toNumericString(1.5e21), "1500000000000000000000")
    assert.strictEqual(roundToPrecision("1.236", 2, false), "1.24")
    assert.strictEqual(roundToPrecision("9.999", 2, false), "10.00")
    assert.strictEqual(roundToPrecision("5", 2, true), "5.00")
  })
  it("places the caret as react-number-format", () => {
    // Typing a 4th digit at the end: the caret stays at the end.
    assert.strictEqual(getCaretPosition("1,234", "123", "1234", 4, { thousandSeparator: "," }), 5)
    // Typing a digit before the separator keeps the caret after the new digit.
    assert.strictEqual(getCaretPosition("12,345", "1,345", "12,345", 2, { thousandSeparator: "," }), 2)
    // The caret never stands in the prefix.
    assert.strictEqual(getCaretPosition("$1", "", "1", 1, { prefix: "$" }), 2)
  })
})

describe("NumberInput logic", () => {
  const options = { allowNegative: true, allowLeadingZeros: true, clampBehavior: "blur" as const }
  const value = (text: string, before = "", extra: Record<string, unknown> = {}) =>
    parseNumberInput(text, before, { ...options, ...extra })?.value
  it("parses typed text as Mantine's onChange value", () => {
    assert.strictEqual(value("12"), 12)
    assert.strictEqual(value("1.", "1"), "1.")
    assert.strictEqual(value("0.10", "0.1"), "0.10")
    assert.strictEqual(value("-"), "-")
    assert.strictEqual(value("", "1"), "")
    assert.strictEqual(value("1a2"), 12)
    assert.strictEqual(value("-3", "", { allowNegative: false }), 3)
    assert.strictEqual(value("1.5", "1", { decimalScale: 0 }), 1)
    assert.strictEqual(value("1.", "1", { decimalScale: 0 }), 1)
    assert.strictEqual(value("1.234", "1.23", { decimalScale: 2 }), 1.23)
    assert.strictEqual(value("1,", "1", { allowedDecimalSeparators: [".", ","] }), "1.")
    assert.strictEqual(value("12", "1", { clampBehavior: "strict", max: 10 }), undefined)
    assert.strictEqual(value("$1,2345", "$1,234", { prefix: "$", thousandSeparator: "," }), 12345)
    assert.strictEqual(value("05", "0", { allowLeadingZeros: true }), "05")
    assert.strictEqual(value("1", "", { isAllowed: () => false }), undefined)
    assert.strictEqual(value("12345678901234"), "12345678901234")
    assert.strictEqual(value("123", "12", { bigint: true }), BigInt(123))
  })
  it("steps with Mantine's precision and bounds", () => {
    const step = { step: 0.1, startValue: 0, allowNegative: true }
    assert.strictEqual(incrementNumber(0.2, step)?.value, 0.3)
    assert.strictEqual(incrementNumber("", { ...step, min: 5 })?.value, 5)
    assert.deepStrictEqual(incrementNumber(9.95, { ...step, max: 10 }), { value: 10, formattedValue: "10.00", reached: "max" })
    assert.strictEqual(decrementNumber(0.3, step)?.value, 0.2)
    assert.deepStrictEqual(decrementNumber(0, { ...step, allowNegative: false }), { value: 0, formattedValue: "0.0", reached: "min" })
    assert.strictEqual(incrementNumber("abc", step), undefined)
    assert.strictEqual(incrementNumber(BigInt(5), { bigint: true, step: BigInt(2) })?.value, BigInt(7))
    assert.strictEqual(decrementNumber("", { bigint: true, startValue: BigInt(3), min: BigInt(4) })?.value, BigInt(4))
  })
  it("sanitizes on blur as Mantine and NumericFormat", () => {
    const blur = (v: number | string, extra: Record<string, unknown> = {}) =>
      blurNumberInput(v, formatNumberInputValue(v, extra as any).numAsString, { ...options, ...extra })
    assert.strictEqual(blur(12, { max: 10 }), 10)
    assert.strictEqual(blur(12, { max: 10, clampBehavior: "none" }), 12)
    assert.strictEqual(blur("007"), 7)
    assert.strictEqual(blur("007", { trimLeadingZeroesOnBlur: false }), "007")
    assert.strictEqual(blur("5.", { max: 3 }), "3.")
    assert.strictEqual(blur("-"), "")
    assert.strictEqual(blur(5, { decimalScale: 2, fixedDecimalScale: true }), 5)
  })
  it("normalizes pasted separators as Mantine", () => {
    const opts = { decimalSeparator: ".", thousandSeparator: ",", allowedDecimalSeparators: [".", ","] }
    assert.strictEqual(normalizePastedValue("1.234,56", opts), "1234.56")
    assert.strictEqual(normalizePastedValue("1,234", opts), "1,234")
    assert.strictEqual(normalizePastedValue("12,5", opts), "12.5")
  })
})

describe("NumberInput behaviour", () => {
  const CartMessage = UiSchema.TaggedEnum({
    UpdatedQuantity: { value: Schema.Union([Schema.Number, Schema.String]), source: Schema.String }
  })
  const Cart = Html.component({
    name: "Cart",
    model: Schema.Struct({ quantity: Schema.Union([Schema.Number, Schema.String]), source: Schema.String }),
    message: CartMessage
  }).make({
    init: () => ({ quantity: 1 as number | string, source: "" }),
    update: (_, { value, source }) => ({ quantity: value, source }),
    view: (h, model) =>
      h.div.children(
        NumberInput(h, {
          label: "Quantity",
          value: model.quantity,
          min: 0,
          max: 3000,
          thousandSeparator: ",",
          onChange: (value, { source }) =>
            CartMessage.UpdatedQuantity({ value: typeof value === "bigint" ? String(value) : value, source })
        }),
        h.output.children(`${typeof model.quantity}:${model.quantity}:${model.source}`)
      )
  })
  const field = HtmlLocator.label("Quantity")
  const output = Locator.tag("output")
  const up = Locator.attr("data-direction", "up")
  const down = Locator.attr("data-direction", "down")
  const mount = (formattedValue: string) =>
    TrackNumberInput({
      formattedValue,
      prefix: "",
      suffix: "",
      thousandSeparator: ",",
      decimalSeparator: ".",
      allowedDecimalSeparators: [".", ","],
      fixedDecimalScale: false,
      allowNegative: true,
      selectAllOnFocus: false
    } as any)

  it.effect("typing formats, arrows and controls step, blur clamps", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Cart, {})
      s.expectMount(mount("1"))
        .type(field, "2")
        .expectMount(mount("2"))
        .expect(output).toHaveText("number:2:event")
        .keydown(field, "ArrowUp")
        .expect(output).toHaveText("number:3:increment")
        .keydown(field, "ArrowDown")
        .expect(output).toHaveText("number:2:decrement")
        .fire(down, "pointerdown", { button: 0 })
        .expect(output).toHaveText("number:1:decrement")
        .type(field, "1234")
        .expect(field).toHaveValue("1,234")
        .expect(output).toHaveText("number:1234:event")
        .type(field, "1,234.")
        .expect(output).toHaveText("string:1234.:event")
        .expect(field).toHaveValue("1,234.")
        .type(field, "5000")
        .blur(field)
        .expect(output).toHaveText("number:3000:blur")
        .expect(up).toBeDisabled()
        .expectMount(mount("3,000"))
    }))

  it.effect("a held control steps again from the mount", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Cart, {})
      s.mounted(TrackNumberInput, { _tag: "Stepped", direction: "up" })
        .expect(output).toHaveText("number:2:increment")
        .mounted(TrackNumberInput, { _tag: "Pasted", text: "1.234,5" })
        .expect(output).toHaveText("number:1.2345:paste")
    }))

  it.effect("disabled renders no handlers and no mount", () =>
    Effect.gen(function*() {
      const Locked = Html.component({
        name: "Locked",
        model: Schema.Struct({}),
        message: Schema.Never
      }).make({
        init: () => ({}),
        update: ($) => $.model,
        view: (h) => NumberInput(h, { label: "Locked", value: 2, disabled: true, onChange: () => undefined as never })
      })
      const s = yield* HtmlScene.make(Locked, {})
      s.expect(HtmlLocator.label("Locked")).toBeDisabled()
        .expect(up).toBeDisabled()
        .expect(HtmlLocator.label("Locked")).toHaveValue("2")
    }))

  it.effect("strict clamping refuses out-of-range text", () =>
    Effect.gen(function*() {
      const Strict = Html.component({
        name: "Strict",
        model: Schema.Struct({ value: Schema.Union([Schema.Number, Schema.String]) }),
        message: CartMessage
      }).make({
        init: () => ({ value: 5 as number | string }),
        update: (_, { value }) => ({ value }),
        view: (h, model) =>
          NumberInput(h, {
            label: "Strict",
            value: model.value,
            max: 10,
            clampBehavior: "strict",
            prefix: "$",
            onChange: (value, { source }) => CartMessage.UpdatedQuantity({ value: value as number, source })
          })
      })
      const strict = HtmlLocator.label("Strict")
      const s = yield* HtmlScene.make(Strict, {})
      s.expectMount(TrackNumberInput({
        formattedValue: "$5",
        prefix: "$",
        suffix: "",
        decimalSeparator: ".",
        allowedDecimalSeparators: [".", ","],
        fixedDecimalScale: false,
        allowNegative: true,
        selectAllOnFocus: false
      } as any))
        .expect(strict).toHaveValue("$5")
        .type(strict, "$50")
        .expectIgnored()
        .expect(strict).toHaveValue("$5")
        .type(strict, "$7")
        .expectMount(TrackNumberInput({
          formattedValue: "$7",
          prefix: "$",
          suffix: "",
          decimalSeparator: ".",
          allowedDecimalSeparators: [".", ","],
          fixedDecimalScale: false,
          allowNegative: true,
          selectAllOnFocus: false
        } as any))
        .expect(strict).toHaveValue("$7")
    }))
})

describe("NumberInput in the browser host", () => {
  const wait = (ms = 5) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const HoldMessage = UiSchema.TaggedEnum({ UpdatedCount: { value: Schema.Number } })
  const Hold = Html.component({
    name: "Hold",
    model: Schema.Struct({ count: Schema.Number }),
    message: HoldMessage
  }).make({
    init: () => ({ count: 0 }),
    update: (_, { value }) => ({ count: value }),
    view: (h, model) =>
      h.div.children(
        NumberInput(h, {
          id: "count",
          label: "Count",
          value: model.count,
          max: 10000,
          stepHoldDelay: 30,
          stepHoldInterval: 10,
          thousandSeparator: ",",
          prefix: "$",
          onChange: (value) => HoldMessage.UpdatedCount({ value: Number(value) || 0 })
        }),
        h.output.attr("id", "out").children(String(model.count))
      )
  })

  it.live("a held control focuses the field and repeats until released", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(Hold, {}, document.getElementById("app")!)
      yield* wait()
      const input = document.getElementById("count") as HTMLInputElement
      const up = document.querySelector("[data-direction=up]") as HTMLButtonElement
      const out = () => Number(document.getElementById("out")!.textContent)
      up.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0 }))
      yield* wait(1)
      assert.strictEqual(out(), 1)
      assert.strictEqual(document.activeElement, input)
      yield* wait(80)
      up.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }))
      // A step already in flight when the pointer lifts can still land; after it, nothing does.
      yield* wait(5)
      const held = out()
      assert.isAbove(held, 3)
      yield* wait(40)
      assert.strictEqual(out(), held)
      assert.strictEqual(input.value, `$${held}`)
    }).pipe(Effect.scoped))

  it.live("the caret stays out of the prefix and steps over separators", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(Hold, {}, document.getElementById("app")!)
      yield* wait()
      const input = document.getElementById("count") as HTMLInputElement
      input.focus()
      input.value = "$1,234"
      input.dispatchEvent(new InputEvent("input", { bubbles: true }))
      yield* wait(5)
      assert.strictEqual(document.getElementById("out")!.textContent, "1234")
      // ArrowLeft at the prefix's edge is cancelled.
      input.setSelectionRange(1, 1)
      const left = new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true })
      input.dispatchEvent(left)
      assert.isTrue(left.defaultPrevented)
      // Backspace right after the separator moves the caret before it.
      input.setSelectionRange(3, 3)
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, cancelable: true }))
      assert.strictEqual(input.selectionStart, 2)
    }).pipe(Effect.scoped))
})

void noop
