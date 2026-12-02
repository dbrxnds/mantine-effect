// @vitest-environment happy-dom
/**
 * Behavior parity of MaskInput (`useMask`): typing into slots, literals,
 * Backspace/Delete, selections, arrows, paste, undo/redo, focus and blur
 * display, `alwaysShowMask`, `showMaskOnFocus`, `autoClear`, `slotChar`,
 * `transform`, `tokens`, optional parts, `modify` and `onComplete`.
 *
 * Mantine's MaskInput is uncontrolled: `useMask` writes the field itself and
 * reports `onChangeRaw(raw, masked)` and `onComplete`. The port is controlled
 * and also reports the slots it shows or hides on focus and blur (a declared
 * divergence), so both sides log a `{ raw, masked, completed }` record only
 * when the raw value changes; the port keeps display-only changes with
 * `put`. The field's live text is compared after every step on both sides.
 */
import { MaskInput as MMaskInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { createElement, useRef } from "react"
import { ARIA_STATES, behaviorParity, blur, click, focus, key, type Scenario, step, type Step, type } from "./behavior.ts"

const FIELD = [...ARIA_STATES, "readonly", "placeholder", "inputmode"]

interface Rec {
  raw: string
  masked: string
  completed: boolean
}

/**
 * Mantine's reports as the port's: `masked` is the text the field shows
 * once `useMask` is done with the event (its `onChangeRaw` gets the text
 * before an `alwaysShowMask` clear puts the empty mask back), and
 * `completed` whether `onComplete` followed. Logged a microtask later, when
 * both are known; the field is uncontrolled, so nothing waits on the state.
 */
const MaskHost = ({ set, props, initial, initialRaw }: {
  readonly set: any
  readonly props: object
  readonly initial: string
  readonly initialRaw: string
}) => {
  const field = useRef<HTMLInputElement | null>(null)
  const raw = useRef(initialRaw)
  const completed = useRef(false)
  return createElement(MMaskInput as any, {
    label: "Masked",
    ...props,
    ref: field,
    defaultValue: initial === "" ? undefined : initial,
    onChangeRaw: (r: string) => {
      if (r === raw.current) return
      raw.current = r
      completed.current = false
      queueMicrotask(() => set("m")({ raw: r, masked: field.current?.value ?? "", completed: completed.current }))
    },
    onComplete: () => (completed.current = true)
  })
}

const mask = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  initial = "",
  extra: Partial<Scenario> = {},
  initialRaw = ""
): Scenario => ({
  initial: { m: { raw: initialRaw, masked: initial, completed: false } },
  // One element type across renders, so React keeps the uncontrolled field.
  mantine: (_, set) => createElement(MaskHost, { set, props, initial, initialRaw }),
  port: (M, h, s, set, put) => {
    const rec = s.m as Rec
    return M.MaskInput(h, {
      label: "Masked",
      ...(props as any),
      value: rec.masked,
      onChange: (masked, { rawValue, completed }) =>
        rawValue === rec.raw ? put("m", { raw: rawValue, masked, completed }) : set("m")({ raw: rawValue, masked, completed })
    })
  },
  steps,
  keep: FIELD,
  ...extra
})

const PHONE = "(999) 999-9999"

/** Moves the caret of the focused field (no layout: set it as a click would). */
const caret = (start: number, end = start): Step =>
  step(`caret ${start}-${end}`, () => {
    ;(document.activeElement as HTMLInputElement).setSelectionRange(start, end)
  })

/** Waits for the animation frame `useMask` clamps the caret in. */
const frame: Step = step("animation frame", () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 5))))

/** A paste: the `paste` event with the clipboard's text (useMask cancels the browser's insertion). */
const paste = (text: string): Step =>
  step(`paste ${JSON.stringify(text)}`, () => {
    const input = document.activeElement as HTMLInputElement
    const data = { getData: (format: string) => (format === "text" || format === "text/plain" ? text : "") }
    const event = new Event("paste", { bubbles: true, cancelable: true }) as any
    Object.defineProperty(event, "clipboardData", { value: data })
    input.dispatchEvent(event)
  })

/** An edit the browser makes without a key `useMask` cancels: autofill or a drop. */
const replaceText = (text: string): Step =>
  step(`replace text with ${JSON.stringify(text)}`, () => {
    const input = document.activeElement as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text)
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: text }))
  })

/** Each character in its own step, as keys arrive in separate tasks. */
const typeEach = (text: string): ReadonlyArray<Step> => [...text].map((char) => type(char))

describe("behavior parity: MaskInput typing", () => {
  it.live("focus shows the slots; typing fills them over the literals; completing reports it", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, ...typeEach("5551234567"), type("8"), blur()])))

  it.live("refused characters change nothing", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, type("a"), type("1"), type(" "), type("-"), type("2")])))

  it.live("Backspace skips literals; Backspace at 0 does nothing", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, ...typeEach("5551"), key("Backspace"), key("Backspace"), key("Backspace"), key("Backspace"), key("Backspace"), key("Backspace")])))

  it.live("Backspace over a selection, Ctrl+Backspace before the caret", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, ...typeEach("5551234"), caret(1, 7), key("Backspace"), caret(4), key("Backspace", { ctrlKey: true })])))

  it.live("Delete removes the next character, skipping literals", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, ...typeEach("555123"), caret(4), key("Delete"), caret(0), key("Delete"), caret(2, 6), key("Delete")])))

  it.live("typing in the middle shifts the rest; over a selection replaces it", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, ...typeEach("555123"), caret(2), type("9"), caret(1, 4), type("0")])))

  it.live("ArrowLeft/ArrowRight skip literals", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, ...typeEach("555123"), caret(6), key("ArrowLeft"), type("7"), caret(4), key("ArrowRight"), type("8")])))

  it.live("letters, upper-case, any and sign tokens", () =>
    behaviorParity(mask({ mask: "aa-AA-**-#9" }, [click("input"), frame, ...typeEach("ab"), type("c"), type("D"), type("e"), type("F"), ...typeEach("x1"), type("+"), type("4")])))

  it.live("transform upper-cases before the slot checks it", () =>
    behaviorParity(mask({ mask: "AAA-999", transform: (ch: string) => ch.toUpperCase() }, [click("input"), frame, ...typeEach("abc123")])))

  it.live("custom tokens and an escaped literal", () =>
    behaviorParity(mask({ mask: "HH\\9HH", tokens: { H: /[0-9a-f]/ } }, [click("input"), frame, ...typeEach("a9g0f1")])))

  it.live("an optional part completes early", () =>
    behaviorParity(mask({ mask: "99-99?-99" }, [click("input"), frame, ...typeEach("1234"), blur(), focus("input"), frame, ...typeEach("56")])))

  it.live("a RegExp-and-literal array mask", () =>
    behaviorParity(mask({ mask: ["+", "1", " ", /\d/, /\d/, /\d/] }, [click("input"), frame, ...typeEach("4567")])))

  it.live("modify switches the mask from the raw value", () =>
    behaviorParity(mask({
      mask: "9999 9999 9999 9999",
      modify: (raw: string) => (raw.startsWith("34") || raw.startsWith("37") ? { mask: "9999 999999 99999" } : undefined)
    }, [click("input"), frame, ...typeEach("3412345678"), key("Backspace")])))
})

describe("behavior parity: MaskInput display", () => {
  it.live("blur hides empty slots; blur with nothing typed empties the field", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, blur(), focus("input"), frame, ...typeEach("55"), blur(), focus("input"), frame, blur()])))

  it.live("alwaysShowMask shows the slots unfocused", () =>
    behaviorParity(mask({ mask: PHONE, alwaysShowMask: true }, [click("input"), frame, ...typeEach("12"), blur()])))

  it.live("showMaskOnFocus false shows slots only after typing", () =>
    behaviorParity(mask({ mask: PHONE, showMaskOnFocus: false }, [click("input"), frame, type("1"), blur(), focus("input"), frame])))

  it.live("slotChar: one per slot", () =>
    behaviorParity(mask({ mask: "99/99/9999", slotChar: "dd/mm/yyyy" }, [click("input"), frame, ...typeEach("12"), blur()])))

  it.live("slotChar #", () => behaviorParity(mask({ mask: "999-999", slotChar: "#" }, [click("input"), frame, type("1"), blur()])))

  it.live("slotChar empty shows no slots", () => behaviorParity(mask({ mask: "999-999", slotChar: "" }, [click("input"), frame, ...typeEach("1234"), blur()])))

  it.live("autoClear empties an incomplete value on blur", () =>
    behaviorParity(mask({ mask: PHONE, autoClear: true }, [click("input"), frame, ...typeEach("555"), blur(), focus("input"), frame, ...typeEach("5551234567"), blur()])))

  it.live("autoClear with alwaysShowMask leaves the empty mask", () =>
    behaviorParity(mask({ mask: "999-999", autoClear: true, alwaysShowMask: true }, [click("input"), frame, type("1"), blur()])))

  it.live("an initial value shows masked", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, type("9"), blur()], "5551234", {}, "5551234")))
})

describe("behavior parity: MaskInput paste, undo, autofill", () => {
  it.live("paste fills from the caret; paste over a selection", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, paste("555-12"), type("3"), caret(1, 4), paste("9")])))

  it.live("paste of formatted text keeps only valid characters", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, paste("(555) 123-4567 ext")])))

  it.live("undo and redo", () =>
    behaviorParity(mask({ mask: "999-999" }, [
      click("input"),
      frame,
      ...typeEach("123"),
      key("z", { ctrlKey: true }),
      key("z", { ctrlKey: true }),
      key("z", { ctrlKey: true, shiftKey: true }),
      key("y", { ctrlKey: true }),
      key("z", { metaKey: true }),
      type("9")
    ])))

  it.live("an autofilled value is masked", () =>
    behaviorParity(mask({ mask: PHONE }, [click("input"), frame, replaceText("5551234567")])))
})

describe("behavior parity: MaskInput states", () => {
  // readOnly: focus and blur show and hide the slots, as Mantine's. Keys and
  // paste aren't played: `useMask`'s keydown and paste handlers edit a
  // read-only field (Mantine's own bug, not copied: the port takes no edit).
  it.live("readOnly shows the slots on focus", () =>
    behaviorParity(mask({ mask: PHONE, readOnly: true }, [click("input"), frame, blur(), focus("input"), frame, blur()], "5551234", {}, "5551234")))

  it.live("a literal a token accepts, after the typed part", () =>
    behaviorParity(mask({ mask: "+1 (999) 999-9999" }, [click("input"), frame, ...typeEach("1555"), key("Backspace"), blur(), focus("input"), frame, type("2")])))

  it.live("focus and blur messages", () =>
    behaviorParity({
      ...mask({ mask: PHONE }, []),
      mantine: (_, set) =>
        createElement(MaskHost, {
          set,
          props: { mask: PHONE, onFocus: () => set("focus")(true), onBlur: () => set("focus")(false) },
          initial: "",
          initialRaw: ""
        }),
      port: (M, h, s, set, put) => {
        const rec = s.m as Rec
        return M.MaskInput(h, {
          label: "Masked",
          mask: PHONE,
          value: rec.masked,
          onFocus: set("focus")(true),
          onBlur: set("focus")(false),
          onChange: (masked, { rawValue, completed }) =>
            rawValue === rec.raw ? put("m", { raw: rawValue, masked, completed }) : set("m")({ raw: rawValue, masked, completed })
        })
      },
      steps: [click("input"), frame, type("5"), blur()]
    }))

  it.live("disabled: no focus, no typing", () =>
    behaviorParity(mask({ mask: PHONE, disabled: true }, [click("input"), type("1")])))
})
