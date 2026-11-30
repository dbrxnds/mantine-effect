// @vitest-environment happy-dom
import { MaskInput as MMaskInput } from "@mantine/core"
import { formatMask as mFormatMask, generatePattern as mGeneratePattern, isMaskComplete as mIsMaskComplete, unformatMask as mUnformatMask } from "@mantine/hooks"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  formatMask,
  generatePattern,
  isMaskComplete,
  MaskInput,
  maskInputDisplay,
  TrackMaskInput,
  unformatMask
} from "../src/components/MaskInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}
const phone = "(999) 999-9999"

describe("MaskInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { mask: phone }],
    ["label description placeholder", { mask: phone, label: "Phone", description: "US", placeholder: "(___) ___-____" }],
    ["error required", { mask: phone, label: "Phone", error: "Invalid", required: true }],
    ["success", { mask: phone, success: true }],
    ["masked value", { mask: phone, value: "(555) 123-4567", onChange: noop }],
    ["partial value", { mask: phone, value: "(555) 1", onChange: noop }],
    ["disabled lg", { mask: phone, disabled: true, size: "lg", radius: "md" }],
    ["sections", { mask: phone, leftSection: "+1", rightSection: "R" }],
    ["style props", { mask: phone, mt: "md", className: "mi", classNames: { input: "mii" } }],
    ["responsive style props", { mask: phone, mt: { base: "xs", md: "xl" } }],
    ["name autocomplete", { mask: phone, name: "tel", autoComplete: "tel" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => MaskInput(h, { id: "mi", ...props } as any), m(MMaskInput, { id: "mi", ...props })))
  }
})

describe("useMask helpers", () => {
  const masks: ReadonlyArray<Record<string, unknown>> = [
    { mask: phone },
    { mask: "AAA-999" },
    { mask: "99/99?/9999" },
    { mask: "\\+9 (999)" },
    { mask: ["(", /\d/, /\d/, ")"] },
    { mask: "aa-99", transform: (c: string) => c.toUpperCase() },
    { mask: "##.##" },
    { mask: "**-**", tokens: { "*": /[a-f]/ } }
  ]
  const raws = ["", "5", "5551234567", "abc123", "12x34", "ABC", "1/2/2024", "+1", "ab12"]
  it("format, unformat, complete and pattern as @mantine/hooks", () => {
    for (const options of masks) {
      for (const raw of raws) {
        const masked = formatMask(raw, options as any)
        assert.strictEqual(masked, mFormatMask(raw, options as any), `${String(options.mask)} ${raw}`)
        assert.strictEqual(unformatMask(masked, options as any), mUnformatMask(masked, options as any))
        assert.strictEqual(isMaskComplete(masked, options as any), mIsMaskComplete(masked, options as any))
      }
      assert.strictEqual(generatePattern("full", options as any), mGeneratePattern("full", options as any))
      assert.strictEqual(generatePattern("full-inexact", options as any), mGeneratePattern("full-inexact", options as any))
    }
  })
  it("shows a value that isn't masked yet, masked", () => {
    assert.strictEqual(maskInputDisplay("5551234567", { mask: phone }), "(555) 123-4567")
    assert.strictEqual(maskInputDisplay("(555) 1", { mask: phone }), "(555) 1")
    assert.strictEqual(maskInputDisplay("(555) 1__-____", { mask: phone }), "(555) 1__-____")
    assert.strictEqual(maskInputDisplay("", { mask: phone, alwaysShowMask: true }), "(___) ___-____")
    assert.strictEqual(maskInputDisplay("", { mask: phone }), "")
  })
})

const PhoneMessage = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String, raw: Schema.String, completed: Schema.Boolean }
})
const PhoneForm = Html.component({
  name: "PhoneForm",
  model: Schema.Struct({ phone: Schema.String, raw: Schema.String, completions: Schema.Number }),
  message: PhoneMessage
}).make({
  init: () => ({ phone: "", raw: "", completions: 0 }),
  update: ($, { value, raw, completed }) => ({
    phone: value,
    raw,
    completions: $.model.completions + (completed ? 1 : 0)
  }),
  view: (h, model) =>
    h.div.children(
      MaskInput(h, {
        id: "phone",
        label: "Phone",
        mask: phone,
        value: model.phone,
        onChange: (value, { rawValue, completed }) => PhoneMessage.UpdatedPhone({ value, raw: rawValue, completed })
      }),
      h.output.attr("id", "out").children(`${model.raw}|${model.completions}`)
    )
})

describe("MaskInput behaviour", () => {
  it.effect("the view issues TrackMaskInput and maps its results to onChange", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(PhoneForm, {})
      s.mounted(TrackMaskInput, { value: "(555) 1", rawValue: "5551", completed: false })
        .expect(HtmlLocator.label("Phone")).toHaveValue("(555) 1")
        .expect(Locator.tag("output")).toHaveText("5551|0")
        .mounted(TrackMaskInput, { value: "(555) 123-4567", rawValue: "5551234567", completed: true })
        .expect(Locator.tag("output")).toHaveText("5551234567|1")
    }))

  const wait = (ms = 5) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const key = (input: HTMLInputElement, k: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init })
    input.dispatchEvent(event)
    return event
  }

  it.live("in the browser host: typing fills the slots, Backspace skips literals, undo restores", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(PhoneForm, {}, document.getElementById("app")!)
      yield* wait()
      const input = document.getElementById("phone") as HTMLInputElement
      const out = () => document.getElementById("out")!.textContent
      input.focus()
      input.dispatchEvent(new FocusEvent("focus"))
      yield* wait()
      assert.strictEqual(input.value, "(___) ___-____")
      for (const digit of "5551234567") {
        assert.isTrue(key(input, digit).defaultPrevented)
        yield* wait(1)
      }
      assert.strictEqual(input.value, "(555) 123-4567")
      assert.strictEqual(out(), "5551234567|1")
      // A letter doesn't match the slot.
      key(input, "x")
      yield* wait(1)
      assert.strictEqual(out(), "5551234567|1")
      input.setSelectionRange(6, 6)
      key(input, "Backspace")
      yield* wait(1)
      assert.strictEqual(input.value, "(551) 234-567_")
      assert.strictEqual(out(), "551234567|1")
      key(input, "z", { ctrlKey: true })
      yield* wait(1)
      assert.strictEqual(input.value, "(555) 123-4567")
      input.dispatchEvent(new FocusEvent("blur"))
      yield* wait(1)
      assert.strictEqual(input.value, "(555) 123-4567")
    }).pipe(Effect.scoped))
})
