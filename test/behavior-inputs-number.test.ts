// @vitest-environment happy-dom
/**
 * Behavior parity of NumberInput: react-number-format's typing and caret,
 * Mantine's value rules, stepping with the arrows and the controls, clamping,
 * blur sanitizing, paste normalization and the held controls.
 */
import { NumberInput as MNumberInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { createElement, useRef } from "react"
import { ARIA_STATES, behaviorParity, blur, click, fill, focus, key, pressElement, type Scenario, step, type Step, type, wait } from "./behavior.ts"
import { m } from "./parity.ts"

const FIELD = [...ARIA_STATES, "readonly", "placeholder", "inputmode", "aria-hidden"]

/** Moves the caret of the focused field (no layout: set it as a click would). */
const caret = (start: number, end = start): Step =>
  step(`caret ${start}-${end}`, () => {
    ;(document.activeElement as HTMLInputElement).setSelectionRange(start, end)
  })

/**
 * Presses a control as a browser can: not at all when it's disabled.
 * happy-dom dispatches pointer events to a disabled button, and Mantine steps
 * on `pointerdown` without checking `disabled` (React filters only mouse
 * events on disabled controls). In a browser a disabled NumberInput's right
 * section has `pointer-events: none`, and a control disabled at a bound gets
 * no press in Firefox/Safari; Chrome's dispatch of pointer events to disabled
 * controls makes Mantine re-send the bound and `onMaxReached`, which the port
 * doesn't copy (Mantine's own bug: the control is disabled).
 */
const press = (selector: string): Step =>
  step(`press ${selector}`, (root) => {
    const control = root.querySelector(selector) as HTMLButtonElement
    if (!control.disabled) pressElement(control)
  })

/**
 * Types each character in its own step, as keys arrive in separate tasks.
 * react-number-format puts a refused edit back synchronously; the port's
 * host puts the Model's value back after the event's task, so several
 * characters typed in one task (which a keyboard can't do) would land on
 * the refused text.
 */
const typeEach = (text: string, selector?: string): ReadonlyArray<Step> =>
  [...text].map((char, i) => type(char, i === 0 ? selector : undefined))

const UP = "[data-direction=up]"
const DOWN = "[data-direction=down]"

/**
 * A NumberInput scenario: the same props on both sides, `onChange` logged as
 * `v`. Bigints are logged as `<n>n` so the log compares.
 */
const show = (value: unknown) => typeof value === "bigint" ? `${value}n` : value
const ni = (props: Record<string, unknown>, initial: unknown, steps: ReadonlyArray<Step>, extra: Partial<Scenario> = {}): Scenario => ({
  initial: { v: initial },
  mantine: (s, set) => m(MNumberInput, { label: "Amount", ...props, value: s.v, onChange: (v: unknown) => set("v")(v) }),
  port: (M, h, s, set) => M.NumberInput(h, { label: "Amount", ...props, value: s.v as any, onChange: (v: unknown) => set("v")(v) }),
  steps,
  keep: FIELD,
  ...extra
})

/** Mantine's `onMinReached`/`onMaxReached` folded into the next `onChange`, as the port reports them. */
const ReachedHost = ({ s, set }: { readonly s: any; readonly set: any }) => {
  const reached = useRef<string | undefined>(undefined)
  return m(MNumberInput, {
    value: s.v.v,
    min: 0,
    max: 2,
    onMinReached: () => (reached.current = "min"),
    onMaxReached: () => (reached.current = "max"),
    onChange: (v: unknown) => {
      set("v")({ v, reached: reached.current })
      reached.current = undefined
    }
  })
}

const logged = (set: any) => (v: unknown) => set("v")(show(v))

describe("behavior parity: NumberInput typing", () => {
  it.live("digits, decimal separator, minus, Backspace", () =>
    behaviorParity(ni({}, "", [
      type("12", "input"),
      type("."),
      type("5"),
      type("0"),
      key("Backspace"),
      key("Backspace"),
      key("Backspace"),
      caret(0),
      type("-"),
      fill("input", "-"),
      fill("input", "")
    ])))

  it.live("a comma types the decimal separator; letters are refused", () =>
    behaviorParity(ni({}, "", [type("3", "input"), type(","), type("2"), type("a"), type(" ")])))

  it.live("leading zeros: kept while typing, trimmed on blur", () =>
    behaviorParity(ni({}, "", [type("007", "input"), blur(), focus("input"), fill("input", "0.0"), type("1"), blur()])))

  it.live("allowLeadingZeros false", () =>
    behaviorParity(ni({ allowLeadingZeros: false }, "", [type("007", "input"), blur()])))

  it.live("trimLeadingZeroesOnBlur false", () =>
    behaviorParity(ni({ trimLeadingZeroesOnBlur: false }, "", [type("0012", "input"), blur()])))

  it.live("allowDecimal false refuses the separator", () =>
    behaviorParity(ni({ allowDecimal: false }, "", [...typeEach("1.5", "input"), type(","), type("2"), key("ArrowUp")])))

  it.live("allowNegative false refuses minus and stops at 0", () =>
    behaviorParity(ni({ allowNegative: false }, "", [type("-3", "input"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")])))

  it.live("decimalScale caps the decimals", () =>
    behaviorParity(ni({ decimalScale: 2 }, "", [...typeEach("1.234", "input"), key("ArrowUp"), blur()])))

  it.live("decimalScale with fixedDecimalScale pads", () =>
    behaviorParity(ni({ decimalScale: 2, fixedDecimalScale: true }, "", [...typeEach("1.5", "input"), blur(), focus("input"), key("ArrowUp")])))

  it.live("thousandSeparator groups while typing; Backspace over a separator", () =>
    behaviorParity(ni({ thousandSeparator: "," }, "", [type("1234567", "input"), key("Backspace"), caret(2), key("Backspace"), key("Backspace"), type("9")])))

  it.live("thousandSeparator true, a space separator, lakh grouping", () =>
    behaviorParity({
      initial: { a: "", b: "", c: "" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MNumberInput, { label: "A", thousandSeparator: true, value: s.a, onChange: set("a") }),
          m(MNumberInput, { label: "B", thousandSeparator: " ", decimalSeparator: ",", value: s.b, onChange: set("b") }),
          m(MNumberInput, { label: "C", thousandSeparator: ",", thousandsGroupStyle: "lakh", value: s.c, onChange: set("c") })
        ),
      port: (M, h, s, set) => [
        M.NumberInput(h, { label: "A", thousandSeparator: true, value: s.a as any, onChange: set("a") }),
        M.NumberInput(h, { label: "B", thousandSeparator: " ", decimalSeparator: ",", value: s.b as any, onChange: set("b") }),
        M.NumberInput(h, { label: "C", thousandSeparator: ",", thousandsGroupStyle: "lakh", value: s.c as any, onChange: set("c") })
      ],
      project: { unwrapMantine: (node) => node.tag === "div" && node.attrs.class === undefined && node.children.length === 3 },
      steps: [
        type("1234567", "input"),
        key("Tab"),
        type("1234567,5"),
        key("Tab"),
        type("12345678"),
        key("ArrowUp")
      ],
      keep: FIELD
    }))

  it.live("prefix and suffix: typing, caret kept out of them", () =>
    behaviorParity(ni({ prefix: "$", suffix: " USD", thousandSeparator: "," }, "", [
      type("1234", "input"),
      caret(0),
      type("5"),
      key("Backspace"),
      caret(9),
      type("6"),
      key("ArrowUp"),
      blur()
    ])))

  it.live("a value given as a number shows formatted; typing over the selection", () =>
    behaviorParity(ni({ prefix: "€ ", thousandSeparator: ".", decimalSeparator: "," }, 1234.5, [
      focus("input"),
      caret(0, 10),
      type("9"),
      type(",25")
    ])))

  it.live("Backspace at the start is cancelled", () =>
    behaviorParity(ni({}, 12, [focus("input"), caret(0), key("Backspace"), key("Backspace")])))

  it.live("isAllowed refuses edits", () =>
    behaviorParity(ni({ isAllowed: (values: any) => values.floatValue === undefined || values.floatValue < 100 }, "", [
      type("99", "input"),
      type("9"),
      key("ArrowUp")
    ])))

  it.live("readOnly: no typing, no stepping, no controls", () =>
    behaviorParity(ni({ readOnly: true }, 5, [click("input"), type("1"), key("ArrowUp"), key("ArrowDown"), blur()])))

  it.live("disabled: controls disabled, no stepping", () =>
    behaviorParity(ni({ disabled: true }, 5, [press(UP), click("input"), key("ArrowUp")])))
})

describe("behavior parity: NumberInput stepping", () => {
  it.live("ArrowUp/ArrowDown from empty start at startValue", () =>
    behaviorParity(ni({}, "", [focus("input"), key("ArrowUp"), key("ArrowUp"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")])))

  it.live("startValue and step", () =>
    behaviorParity(ni({ startValue: 10, step: 5 }, "", [focus("input"), key("ArrowDown"), key("ArrowDown"), fill("input", ""), key("ArrowUp")])))

  it.live("decimal steps keep their precision", () =>
    behaviorParity(ni({ step: 0.1 }, 0.2, [focus("input"), key("ArrowUp"), key("ArrowUp"), key("ArrowDown"), fill("input", "1.25"), key("ArrowUp")])))

  it.live("min/max bound the steps and disable the controls", () =>
    behaviorParity(ni({ min: 0, max: 3 }, 2, [focus("input"), key("ArrowUp"), key("ArrowUp"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")])))

  it.live("controls step, focus the field and refuse past the bounds", () =>
    behaviorParity(ni({ min: -1, max: 1 }, 0, [press(UP), press(UP), press(DOWN), press(DOWN), press(DOWN), press(DOWN)])))

  it.live("controls from empty, with a min above 0", () =>
    behaviorParity(ni({ min: 5 }, "", [press(DOWN), fill("input", ""), press(UP), press(UP)])))

  it.live("stepping from an unfinished number", () =>
    behaviorParity(ni({}, "", [type("1.", "input"), key("ArrowUp"), fill("input", "-"), key("ArrowUp"), fill("input", "2.50"), key("ArrowDown")])))

  it.live("withKeyboardEvents false", () =>
    behaviorParity(ni({ withKeyboardEvents: false }, 1, [focus("input"), key("ArrowUp"), key("ArrowDown"), press(UP)])))

  it.live("hideControls hides them; arrows still step", () =>
    behaviorParity(ni({ hideControls: true }, 1, [focus("input"), key("ArrowUp")])))

  it.live("a custom rightSection replaces the controls", () =>
    behaviorParity(ni({ rightSection: "kg" }, 1, [focus("input"), key("ArrowUp")])))

  it.live("onMinReached / onMaxReached and the step source", () =>
    behaviorParity({
      // The log and the state hold `{ v, reached }` records.
      initial: { v: { v: 1 } },
      mantine: (s, set) => createElement(ReachedHost, { s, set }),
      port: (M, h, s, set) =>
        M.NumberInput(h, {
          value: (s.v as any).v,
          min: 0,
          max: 2,
          onChange: (v, details) => set("v")({ v, reached: details.reached })
        }),
      steps: [focus("input"), key("ArrowUp"), key("ArrowUp"), key("ArrowUp"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")],
      keep: FIELD
    }))
})

describe("behavior parity: NumberInput clamping", () => {
  it.live("clampBehavior blur (default) clamps on blur", () =>
    behaviorParity(ni({ min: 10, max: 20 }, "", [type("50", "input"), blur(), focus("input"), fill("input", "5"), blur(), focus("input"), fill("input", "15."), blur()])))

  it.live("clampBehavior strict refuses out-of-range text", () =>
    behaviorParity(ni({ min: 10, max: 20, clampBehavior: "strict" }, 15, [focus("input"), caret(2), type("0"), key("Backspace"), type("9"), key("ArrowUp"), key("ArrowUp")])))

  it.live("clampBehavior none keeps out-of-range values", () =>
    behaviorParity(ni({ min: 0, max: 10, clampBehavior: "none" }, "", [type("50", "input"), blur(), focus("input"), key("ArrowUp")])))

  it.live("blur reports through onBlur when nothing changes", () =>
    behaviorParity({
      initial: { v: 3 },
      mantine: (s, set) => m(MNumberInput, { value: s.v, onChange: set("v"), onBlur: () => set("blurred")(true), onFocus: () => set("focused")(true) }),
      port: (M, h, s, set) =>
        M.NumberInput(h, { value: s.v as any, onChange: set("v"), onBlur: set("blurred")(true), onFocus: set("focused")(true) }),
      steps: [focus("input"), blur()],
      keep: FIELD
    }))
})

describe("behavior parity: NumberInput focus and paste", () => {
  it.live("selectAllOnFocus selects the text, typing replaces it", () =>
    behaviorParity(ni({ selectAllOnFocus: true }, 1234, [focus("input"), wait(20), type("5")])))

  /**
   * A paste: the `paste` event with the clipboard's text, then, unless it's
   * cancelled, the browser's insertion at the selection.
   */
  const paste = (text: string): Step =>
    step(`paste ${JSON.stringify(text)}`, (root) => {
      const input = root.querySelector("input:not([type=hidden])") as HTMLInputElement
      if (document.activeElement !== input) input.focus()
      const data = { getData: (format: string) => (format === "text" || format === "text/plain" ? text : "") }
      const event = new Event("paste", { bubbles: true, cancelable: true }) as any
      Object.defineProperty(event, "clipboardData", { value: data })
      if (!input.dispatchEvent(event)) return
      const start = input.selectionStart ?? input.value.length
      const end = input.selectionEnd ?? start
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
        input,
        input.value.slice(0, start) + text + input.value.slice(end)
      )
      input.setSelectionRange(start + text.length, start + text.length)
      input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }))
    })

  it.live("pasted separators are normalized", () =>
    behaviorParity(ni({}, "", [paste("1.234,5"), fill("input", ""), paste("1,234.5"), fill("input", ""), paste("12")])))

  it.live("paste with a thousand separator and prefix", () =>
    behaviorParity(ni({ thousandSeparator: ",", prefix: "$" }, "", [paste("1,234,567.89"), type("1")])))

  it.live("paste into the middle", () =>
    behaviorParity(ni({ thousandSeparator: "," }, 1000, [focus("input"), caret(1), paste("2.000"), type("3")])))
})

describe("behavior parity: NumberInput held controls", () => {
  /** Holds a control down for `ms`, then releases it. */
  const hold = (selector: string, ms: number): Step =>
    step(`hold ${selector} ${ms}ms`, async (root) => {
      const control = root.querySelector(selector) as HTMLElement
      const init = { bubbles: true, cancelable: true, pointerId: 1, button: 0, buttons: 1 }
      control.dispatchEvent(new PointerEvent("pointerdown", init))
      control.dispatchEvent(new MouseEvent("mousedown", init))
      await new Promise((resolve) => setTimeout(resolve, ms))
      control.dispatchEvent(new PointerEvent("pointerup", { ...init, buttons: 0 }))
      control.dispatchEvent(new MouseEvent("mouseup", { ...init, buttons: 0 }))
    })

  it.live("stepHoldDelay/stepHoldInterval repeat while held", () =>
    // Steps at 0, 300, 400, 500ms; released at 550.
    behaviorParity(ni({ stepHoldDelay: 300, stepHoldInterval: 100 }, 0, [hold(UP, 550), wait(300), hold(DOWN, 150)])))

  it.live("a held control stops when the pointer leaves", () =>
    behaviorParity(ni({ stepHoldDelay: 200, stepHoldInterval: 100 }, 0, [
      step("press and leave", async (root) => {
        const control = root.querySelector(UP) as HTMLElement
        const init = { bubbles: true, cancelable: true, pointerId: 1, button: 0, buttons: 1 }
        control.dispatchEvent(new PointerEvent("pointerdown", init))
        await new Promise((resolve) => setTimeout(resolve, 50))
        control.dispatchEvent(new PointerEvent("pointerleave", { ...init, bubbles: false }))
        control.dispatchEvent(new PointerEvent("pointerout", init))
        await new Promise((resolve) => setTimeout(resolve, 400))
      })
    ])))

  it.live("without stepHoldInterval a hold steps once", () =>
    behaviorParity(ni({ stepHoldDelay: 100 }, 0, [hold(UP, 350)])))
})

describe("behavior parity: NumberInput bigint", () => {
  const big = (props: Record<string, unknown>, initial: unknown, steps: ReadonlyArray<Step>): Scenario => ({
    initial: { v: initial },
    mantine: (s, set) => m(MNumberInput, { label: "Big", ...props, value: s.v, onChange: logged(set) }),
    port: (M, h, s, set) => M.NumberInput(h, { label: "Big", ...props, value: s.v as any, onChange: logged(set) }),
    steps,
    keep: FIELD
  })

  it.live("steps and types as bigint", () =>
    behaviorParity({
      ...big({}, 9007199254740993n, [focus("input"), key("ArrowUp"), key("ArrowDown"), key("ArrowDown"), type("1"), type(".")]),
      // The harness state holds what was logged: keep the bigint for the field.
      mantine: (s, set) =>
        m(MNumberInput, {
          label: "Big",
          value: typeof s.v === "string" && s.v.endsWith("n") ? BigInt(s.v.slice(0, -1)) : s.v,
          onChange: logged(set)
        }),
      port: (M, h, s, set) =>
        M.NumberInput(h, {
          label: "Big",
          value: (typeof s.v === "string" && s.v.endsWith("n") ? BigInt(s.v.slice(0, -1)) : s.v) as any,
          onChange: logged(set)
        })
    }))

  it.live("bigint bounds clamp on blur and at the controls", () =>
    behaviorParity({
      ...big({}, 5n, []),
      mantine: (s, set) =>
        m(MNumberInput, {
          label: "Big",
          min: 0n,
          max: 10n,
          value: typeof s.v === "string" && s.v.endsWith("n") ? BigInt(s.v.slice(0, -1)) : s.v,
          onChange: logged(set)
        }),
      port: (M, h, s, set) =>
        M.NumberInput(h, {
          label: "Big",
          min: 0n,
          max: 10n,
          value: (typeof s.v === "string" && s.v.endsWith("n") ? BigInt(s.v.slice(0, -1)) : s.v) as any,
          onChange: logged(set)
        }),
      steps: [focus("input"), fill("input", "50"), blur(), press(DOWN), fill("input", "-3"), blur(), fill("input", ""), press(UP)]
    }))
})
