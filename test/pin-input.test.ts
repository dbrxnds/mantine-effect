// @vitest-environment happy-dom
import { PinInput as MPinInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createPinArray, ManagePinFocus, PinInput } from "../src/components/PinInput.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("PinInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value length name form", { value: "12", length: 6, name: "code", form: "f" }],
    ["number", { type: "number", value: "4" }],
    ["mask", { mask: true, value: "ab" }],
    ["regexp type, inputType, inputMode", { type: /^[a-f]+$/, inputType: "text", inputMode: "numeric" }],
    ["placeholder aria-label", { placeholder: "-", ariaLabel: "Code" }],
    ["error", { error: true }],
    ["success", { success: true }],
    ["disabled", { disabled: true, value: "1" }],
    ["readOnly", { readOnly: true, value: "1" }],
    ["sizes radius gap", { size: "xl", radius: "md", gap: "lg" }],
    ["xs numeric gap", { size: "xs", gap: 4 }],
    ["filled variant", { variant: "filled" }],
    ["unstyled variant", { variant: "unstyled" }],
    ["no one-time-code", { oneTimeCode: false }],
    ["autoFocus", { autoFocus: true }],
    ["grow", { grow: true, length: 5 }],
    ["grow without overflow guard, justify", { grow: true, preventGrowOverflow: false, justify: "center" }],
    ["style props classNames", { mt: "md", className: "extra", classNames: { pinInput: "cell", input: "field", root: "grp" } }],
    ["responsive style props", { mt: { base: "xs", sm: "xl" }, w: { base: 200, md: 300 } }],
    ["styles", { styles: { input: { color: "red" }, root: { padding: "2px" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => PinInput(h, { id: "pin", ...props } as any),
        m(MPinInput, { id: "pin", onChange: noop, ...props })
      ))
  }
  it.effect("per-cell and hidden input props", () =>
    expectParity(
      (h) =>
        PinInput(h, {
          id: "pin",
          length: 2,
          getInputProps: (index) => ({ "data-cell": String(index) }),
          hiddenInputProps: { "data-hidden": "yes" }
        }),
      m(MPinInput, {
        id: "pin",
        length: 2,
        onChange: noop,
        getInputProps: (index: number) => ({ "data-cell": String(index) }),
        hiddenInputProps: { "data-hidden": "yes" }
      })
    ))
})

describe("PinInput logic", () => {
  it("createPinArray", () => {
    assert.deepStrictEqual(createPinArray(4, "12"), ["1", "2", "", ""])
    assert.deepStrictEqual(createPinArray(2, "1234"), ["1", "2"])
    assert.deepStrictEqual(createPinArray(3, "1 3"), ["1", "", "3"])
    assert.deepStrictEqual(createPinArray(0, "1"), [])
  })
})

describe("PinInput behaviour", () => {
  const PinMessage = UiSchema.TaggedEnum({
    UpdatedCode: { code: Schema.String },
    CompletedCode: { code: Schema.String }
  })
  const Verify = Html.component({
    name: "Verify",
    model: Schema.Struct({ code: Schema.String, completed: Schema.Number }),
    message: PinMessage
  }).make({
    init: () => ({ code: "", completed: 0 }),
    update: ($, message) =>
      PinMessage.match(message, {
        UpdatedCode: ({ code }) => ({ ...$.model, code }),
        CompletedCode: ({ code }) => ({ code, completed: $.model.completed + 1 })
      }),
    view: (h, model) =>
      h.div.children(
        PinInput(h, {
          id: "pin",
          type: "number",
          length: 4,
          value: model.code,
          onChange: (code, { completed }) =>
            completed ? PinMessage.CompletedCode({ code }) : PinMessage.UpdatedCode({ code })
        }),
        h.output.children(`${model.code}|${model.completed}`)
      )
  })
  const cell = (n: number) => Locator.attr("id", `pin-${n}`)
  const mount = ManagePinFocus({ pattern: "^[0-9]+$", flags: "", numeric: false, readOnly: false, placeholder: "○", manageFocus: true })

  it.effect("typing fills cells and sends the code; filling the last cell completes it once", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Verify, {})
      s.expectMount(mount)
        .type(cell(1), "4")
        .type(cell(2), "2")
        .expect(Locator.tag("output")).toHaveText("42|0")
        .expect(cell(2)).toHaveValue("2")
        // A letter doesn't match `type: "number"`: the cell clears.
        .type(cell(3), "x")
        .expect(cell(3)).toHaveValue("")
        .expect(Locator.tag("output")).toHaveText("42|0")
        // Typing into a filled cell replaces its character with the new one.
        .type(cell(1), "47")
        .expect(Locator.tag("output")).toHaveText("72|0")
        .type(cell(3), "1")
        .type(cell(4), "9")
        .expect(Locator.tag("output")).toHaveText("7219|1")
        // Replacing a character of a complete code doesn't complete it again.
        .type(cell(4), "98")
        .expect(Locator.tag("output")).toHaveText("7218|1")
        .keydown(cell(2), "Delete")
        .expect(Locator.tag("output")).toHaveText("718|1")
        .keydown(cell(1), "Backspace")
        .expect(Locator.tag("output")).toHaveText("18|1")
        .expect(HtmlLocator.role("group")).toHaveAttribute("id", "pin")
    }))

  it.effect("a pasted or autofilled code fills every cell", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Verify, {})
      s.expectMount(mount)
        .fire(cell(1), "paste", { text: "12 34", files: [] })
        .expect(Locator.tag("output")).toHaveText("1234|1")
        .expect(cell(4)).toHaveValue("4")
        .expect(Locator.attr("type", "hidden")).toHaveValue("1234")
        .type(cell(1), "987")
        .expect(Locator.tag("output")).toHaveText("987|1")
    }))

  it.effect("a pasted code that doesn't match is ignored", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Verify, {})
      s.expectMount(mount)
        .fire(cell(1), "paste", { text: "ab", files: [] })
        .expectIgnored()
        .expect(Locator.tag("output")).toHaveText("|0")
    }))
})

describe("PinInput in the browser host", () => {
  const wait = (ms = 5) => Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const CodeMessage = UiSchema.TaggedEnum({ UpdatedCode: { code: Schema.String } })
  const Code = Html.component({
    name: "Code",
    model: Schema.Struct({ code: Schema.String }),
    message: CodeMessage
  }).make({
    init: () => ({ code: "" }),
    update: (_, { code }) => ({ code }),
    view: (h, model) =>
      h.div.children(
        ...PinInput(h, {
          id: "otp",
          type: "number",
          inputMode: "numeric",
          value: model.code,
          onChange: (code) => CodeMessage.UpdatedCode({ code })
        })
      )
  })
  const cell = (n: number) => document.getElementById(`otp-${n}`) as HTMLInputElement
  const key = (target: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    return event
  }

  it.live("focus follows typing, the arrows and Backspace; the focused cell has no placeholder", () =>
    Effect.gen(function*() {
      document.body.innerHTML = `<main id="app"></main>`
      yield* BrowserHost.mountEffect(Code, {}, document.getElementById("app")!)
      yield* wait()
      cell(1).focus()
      assert.strictEqual(cell(1).placeholder, "")
      assert.strictEqual(cell(2).placeholder, "○")
      cell(1).value = "4"
      cell(1).dispatchEvent(new InputEvent("input", { bubbles: true }))
      yield* wait()
      assert.strictEqual(document.activeElement, cell(2))
      assert.strictEqual(cell(1).placeholder, "○")
      // Not a digit, with inputMode "numeric": cancelled.
      assert.isTrue(key(cell(2), "x").defaultPrevented)
      assert.isTrue(key(cell(2), "ArrowLeft").defaultPrevented)
      assert.strictEqual(document.activeElement, cell(1))
      key(cell(1), "ArrowRight")
      key(cell(2), "Backspace")
      assert.strictEqual(document.activeElement, cell(1))
      key(cell(1), "Tab")
      assert.strictEqual(document.activeElement, cell(1))
      key(cell(2), "Tab", { shiftKey: true })
      assert.strictEqual(document.activeElement, cell(1))
    }).pipe(Effect.scoped))
})
