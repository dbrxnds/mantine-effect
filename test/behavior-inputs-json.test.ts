// @vitest-environment happy-dom
/**
 * Behavior parity of JsonInput: typing, validation on blur (the error until
 * focus comes back), `formatOnBlur` with `indentSpaces`, `serialize` and
 * `deserialize`, `readOnly`, `disabled`, the caller's own `error`, and the
 * focus and blur callbacks.
 */
import { JsonInput as MJsonInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, fill, focus, type Scenario, type Step, type } from "./behavior.ts"
import { m } from "./parity.ts"

const FIELD = [...ARIA_STATES, "readonly", "placeholder", "autocomplete", "aria-describedby"]

// happy-dom has no `document.fonts`; Mantine's autosize listens to it.
if ((document as any).fonts === undefined) {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { addEventListener: () => {}, removeEventListener: () => {}, ready: Promise.resolve() }
  })
}

/**
 * React mirrors a controlled textarea's value into its text content (its
 * `defaultValue`), as it does an input's `value` attribute, which the harness
 * drops; the live value is compared instead.
 */
const ignoreTextareaContent = {
  unwrapMantine: (node: any) => {
    if (node.tag === "textarea") node.children = []
    return false
  }
}

const json = (props: Record<string, unknown>, initial: string, steps: ReadonlyArray<Step>, extra: Partial<Scenario> = {}): Scenario => ({
  initial: { v: initial },
  mantine: (s, set) =>
    m(MJsonInput, {
      label: "Config",
      ...props,
      value: s.v,
      onChange: set("v"),
      onFocus: () => set("focus")(true),
      onBlur: () => set("focus")(false)
    }),
  port: (M, h, s, set) =>
    M.JsonInput(h, {
      label: "Config",
      ...(props as any),
      value: s.v as string,
      onChange: set("v"),
      onFocus: set("focus")(true),
      onBlur: set("focus")(false)
    }),
  steps,
  project: ignoreTextareaContent,
  keep: FIELD,
  ...extra
})

describe("behavior parity: JsonInput", () => {
  it.live("invalid text shows the validation error on blur, until focus comes back", () =>
    behaviorParity(json({ validationError: "Invalid JSON" }, "", [type('{"a":', "textarea"), blur(), click("textarea"), type("1}"), blur()])))

  it.live("without validationError the field is only styled invalid", () =>
    behaviorParity(json({}, "", [type("{", "textarea"), blur(), focus("textarea"), blur()])))

  it.live("formatOnBlur formats valid text with indentSpaces", () =>
    behaviorParity(json({ formatOnBlur: true, indentSpaces: 4 }, "", [type('{"a":1,"b":[1,2]}', "textarea"), blur(), focus("textarea"), blur()])))

  it.live("formatOnBlur leaves invalid and empty text alone", () =>
    behaviorParity(json({ formatOnBlur: true, validationError: "Bad" }, "", [focus("textarea"), blur(), type("[1,", "textarea"), blur(), fill("textarea", "   "), blur()])))

  it.live("formatOnBlur with readOnly doesn't format; invalid text still shows the error", () =>
    behaviorParity(json({ formatOnBlur: true, readOnly: true, validationError: "Bad" }, '{"a":1}', [click("textarea"), blur()])))

  it.live("an invalid initial value shows the error before any focus", () =>
    behaviorParity(json({ validationError: "Bad" }, "{oops", [click("textarea"), fill("textarea", "{}"), blur()])))

  it.live("readOnly with an invalid value", () =>
    behaviorParity(json({ readOnly: true, validationError: "Bad" }, "{oops", [click("textarea"), blur()])))

  it.live("the caller's error shows while the text is valid", () =>
    behaviorParity(json({ error: "Required", validationError: "Bad" }, "", [click("textarea"), blur(), type("{", "textarea"), blur(), focus("textarea")])))

  it.live("custom serialize and deserialize", () =>
    behaviorParity(json({
      formatOnBlur: true,
      validationError: "Not a number list",
      deserialize: (text: string) => {
        const parts = text.split(",").map((p) => p.trim())
        if (parts.some((p) => p === "" || Number.isNaN(Number(p)))) throw new Error("bad")
        return parts.map(Number)
      },
      serialize: (value: unknown) => (value as Array<number>).join(", ")
    }, "", [type("1,2,3", "textarea"), blur(), focus("textarea"), type(",x"), blur()])))

  it.live("disabled", () =>
    behaviorParity(json({ disabled: true, validationError: "Bad" }, "{", [click("textarea"), type("x")])))

  it.live("autosize with minRows", () =>
    behaviorParity(json({ autosize: true, minRows: 4, formatOnBlur: true }, "", [type('{"a":{"b":1}}', "textarea"), blur()])))
})
