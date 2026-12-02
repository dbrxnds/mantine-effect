// @vitest-environment happy-dom
/**
 * Behavior parity of PinInput: typing across cells, focus movement,
 * Backspace/Delete, arrows, Space, Shift+Tab, paste and one-time-code
 * autofill, `type`, `mask`, `inputMode`, `readOnly`, `disabled`,
 * `manageFocus` and `onComplete`.
 */
import { PinInput as MPinInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { createElement, useRef } from "react"
import { ARIA_STATES, behaviorParity, blur, click, fill, key, type Scenario, step, type Step, type } from "./behavior.ts"
import { m } from "./parity.ts"

const FIELD = [...ARIA_STATES, "readonly", "placeholder", "aria-label", "autocomplete", "inputmode", "name"]

/**
 * Mantine's `onChange` and `onComplete` folded into one record, as the port
 * reports them (`onChange(code, { completed })`). Mantine calls `onComplete`
 * right after `onChange`, so it marks the record `onChange` just logged.
 */
const PinHost = ({ s, set, props }: { readonly s: any; readonly set: any; readonly props: object }) => {
  const last = useRef<{ v: string; completed: boolean } | undefined>(undefined)
  return m(MPinInput, {
    ...props,
    value: s.v,
    onChange: (v: string) => {
      last.current = { v, completed: false }
      set("v")(last.current)
    },
    onComplete: () => {
      if (last.current) last.current.completed = true
    }
  })
}

/**
 * Types each character in its own step, as keys arrive in separate tasks.
 * Mantine re-renders inside each key's event; the port renders in a
 * microtask after it, so characters typed in one task (which a keyboard
 * can't do) would each edit the code as it was before the first.
 */
const typeEach = (text: string): ReadonlyArray<Step> => [...text].map((char) => type(char))

/**
 * After each step, the hidden input's value is written on it as
 * `data-hidden-value`, so the code a form submits compares too: the harness
 * skips hidden inputs' live value, and a hidden input's `value` attribute is
 * its value only once something sets it (React writes `""`, the port
 * doesn't), so the attribute itself is left out.
 */
const mirrorHidden = step("hidden input value", (root) => {
  for (const input of Array.from(root.querySelectorAll("input[type=hidden]")) as Array<HTMLInputElement>) {
    input.setAttribute("data-hidden-value", input.value)
  }
})
const withHidden = (steps: ReadonlyArray<Step>): ReadonlyArray<Step> => steps.flatMap((s) => [s, mirrorHidden])
const dropHiddenValue = (node: any) => {
  if (node.tag === "input" && node.attrs.type === "hidden") delete node.attrs.value
  return false
}
const hiddenProject = { unwrap: dropHiddenValue, unwrapMantine: dropHiddenValue }

/**
 * Without `completed`: Mantine's `onComplete` remembers (a ref) whether it
 * fired since the code was last reported incomplete, so the first edit of a
 * code the caller gave complete fires it again; the port's `completed` is
 * the edit that turns an incomplete code complete (a declared divergence in
 * `PinInput.ts`). Used where the code starts complete.
 */
const codeOnly = (scenario: Scenario): Scenario => ({
  ...scenario,
  mantine: (s, set) => scenario.mantine(s, (key) => (v: any) => set(key)(v.v)),
  port: (M, h, s, set, put) => scenario.port(M, h, s, (key) => (v: any) => set(key)(v.v), put)
})

const pin = (props: Record<string, unknown>, initial: string, steps: ReadonlyArray<Step>, extra: Partial<Scenario> = {}): Scenario => ({
  // The state holds the last `{ v, completed }` record; the value is its `v`.
  initial: { v: initial },
  mantine: (s, set) => createElement(PinHost, { s: { v: typeof s.v === "object" ? (s.v as any).v : s.v }, set, props }),
  port: (M, h, s, set) =>
    M.PinInput(h, {
      ...props,
      value: typeof s.v === "object" ? (s.v as any).v : s.v as string,
      onChange: (v, { completed }) => set("v")({ v, completed })
    }),
  steps: withHidden(steps),
  project: hiddenProject,
  keep: FIELD,
  ...extra
})

/** A press on the `index`th cell. */
const clickCell = (index: number): Step => click("input:not([type=hidden])", index)

/**
 * A paste on the focused cell: the `paste` event with the clipboard's text,
 * then, unless it's cancelled, the browser's insertion (Mantine cancels it).
 */
const paste = (text: string): Step =>
  step(`paste ${JSON.stringify(text)}`, () => {
    const input = document.activeElement as HTMLInputElement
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
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }))
  })

/** The browser's one-time-code autofill: the whole code lands in the focused cell. */
const autofill = (text: string): Step =>
  step(`autofill ${JSON.stringify(text)}`, () => {
    const input = document.activeElement as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text)
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: text }))
  })

/** Moves the caret of the focused cell to its end (a click after the character). */
const caretToEnd = step("caret to end", () => {
  const input = document.activeElement as HTMLInputElement
  input.setSelectionRange(input.value.length, input.value.length)
})

describe("behavior parity: PinInput typing and focus", () => {
  it.live("typing fills the cells and moves focus; completing reports it", () =>
    behaviorParity(pin({}, "", [clickCell(0), type("1"), type("2"), type("3"), type("4"), type("5")])))

  it.live("typing a whole code at once", () =>
    behaviorParity(pin({ length: 6 }, "", [clickCell(0), ...typeEach("a1b2c3")])))

  it.live("type number refuses letters, alphanumeric refuses symbols", () =>
    behaviorParity({
      ...pin({ type: "number" }, "", [clickCell(0), type("a"), type("1"), type("-"), type("2")]),
      keep: FIELD
    }))

  it.live("alphanumeric refuses symbols", () =>
    behaviorParity(pin({}, "", [clickCell(0), type("!"), type("x"), type(" "), type("Y")])))

  it.live("a RegExp type", () =>
    behaviorParity(pin({ type: /^[a-c]+$/ }, "", [clickCell(0), type("a"), type("d"), type("b"), type("c")])))

  it.live("a press selects the cell's character; typing replaces it", () =>
    behaviorParity(codeOnly(pin({}, "1234", [clickCell(1), type("9"), clickCell(3), type("8")]))))

  it.live("typing the cell's own character moves on", () =>
    behaviorParity(codeOnly(pin({}, "1234", [clickCell(0), type("1"), type("2"), type("5")]))))

  it.live("a second character after the caret replaces the cell", () =>
    behaviorParity(codeOnly(pin({}, "1234", [clickCell(1), caretToEnd, type("7"), caretToEnd, type("!")]))))

  it.live("completing, then editing a full code, then completing again", () =>
    behaviorParity(pin({}, "", [
      clickCell(0),
      ...typeEach("1234"),
      clickCell(1),
      type("9"),
      clickCell(3),
      key("Backspace"),
      type("5")
    ])))

  it.live("a full code given by the caller, then edited", () =>
    behaviorParity(codeOnly(pin({}, "1234", [clickCell(2), type("0")]))))

  it.live("placeholder clears on the focused cell only", () =>
    behaviorParity(pin({ placeholder: "*" }, "", [clickCell(0), key("Tab"), key("Tab"), blur()])))
})

describe("behavior parity: PinInput keys", () => {
  it.live("Backspace clears and moves back; on an empty cell it moves back", () =>
    behaviorParity(pin({}, "1234", [clickCell(3), key("Backspace"), key("Backspace"), key("Backspace"), key("Backspace"), key("Backspace")])))

  it.live("Backspace on the last cell clears it and stays", () =>
    behaviorParity(pin({}, "1234", [clickCell(3), caretToEnd, key("Backspace"), key("Backspace")])))

  it.live("Delete clears the cell and stays", () =>
    behaviorParity(pin({}, "1234", [clickCell(1), key("Delete"), key("Delete"), clickCell(3), key("Delete")])))

  it.live("ArrowLeft/ArrowRight move between cells, stopping at the ends", () =>
    behaviorParity(pin({}, "12", [clickCell(0), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight"), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft")])))

  it.live("Space moves on; Shift+Tab moves back; Tab leaves", () =>
    behaviorParity(pin({}, "", [clickCell(0), key(" "), key(" "), key("Tab", { shiftKey: true }), key("Tab", { shiftKey: true }), key("Tab", { shiftKey: true }), key("Tab")])))

  it.live("inputMode numeric cancels keys that aren't digits", () =>
    behaviorParity(pin({ inputMode: "numeric" }, "", [clickCell(0), type("a"), type("1"), key(" "), key("ArrowLeft"), type("b"), key("Backspace")])))

  it.live("manageFocus false: no focus moves", () =>
    behaviorParity(pin({ manageFocus: false }, "", [clickCell(0), type("1"), key("ArrowRight"), key(" "), key("Tab", { shiftKey: true }), clickCell(1), key("Backspace"), key("Backspace")])))
})

describe("behavior parity: PinInput paste and autofill", () => {
  it.live("a pasted code fills the cells and focuses the next empty one", () =>
    behaviorParity(pin({ length: 6 }, "", [clickCell(0), paste("123"), paste("12 34\n56"), paste("abc!")])))

  it.live("a pasted number code into a number PinInput, then a refused one", () =>
    behaviorParity(pin({ type: "number" }, "", [clickCell(2), paste("12ab"), paste("9876")])))

  it.live("one-time-code autofill fills the cells", () =>
    behaviorParity(pin({ length: 6 }, "", [clickCell(0), autofill("654321")])))

  it.live("a partial autofill focuses the next cell", () =>
    behaviorParity(pin({ length: 6 }, "", [clickCell(0), autofill("987")])))

  it.live("a refused autofill changes nothing", () =>
    behaviorParity(pin({ type: "number" }, "", [clickCell(0), autofill("12a")])))

  it.live("fill (insertFromPaste input without a paste event)", () =>
    behaviorParity(pin({}, "", [fill("input:not([type=hidden])", "ABCD")])))
})

describe("behavior parity: PinInput states", () => {
  it.live("readOnly: no typing, keys, paste", () =>
    behaviorParity(pin({ readOnly: true }, "12", [clickCell(0), type("9"), key("Backspace"), key("Delete"), key("ArrowRight"), paste("5555")])))

  it.live("disabled: nothing happens", () =>
    behaviorParity(pin({ disabled: true }, "12", [clickCell(0), type("9")])))

  it.live("mask, inputType, oneTimeCode false, ariaLabel, name", () =>
    behaviorParity(pin({ mask: true, oneTimeCode: false, ariaLabel: "Code", name: "code", length: 3 }, "", [clickCell(0), ...typeEach("123")])))

  it.live("inputType overrides the mask", () =>
    behaviorParity(pin({ mask: true, inputType: "tel", type: "number" }, "", [clickCell(0), ...typeEach("42")])))

  it.live("error and success follow the code", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) => m(MPinInput, { value: s.v, onChange: set("v"), error: s.v === "0000", success: s.v === "1234" }),
      port: (M, h, s, set) => M.PinInput(h, { value: s.v as string, onChange: set("v"), error: s.v === "0000", success: s.v === "1234" }),
      steps: withHidden([clickCell(0), ...typeEach("1234"), clickCell(0), paste("0000")]),
      project: hiddenProject,
      keep: FIELD
    }))
})
