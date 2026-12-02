// @vitest-environment happy-dom
/**
 * Behavior parity of PillsInput and Pill on their own (see `test/behavior.ts`):
 * a box of removable pills and a text field. Both sides report `text` (the
 * field's onChange) and `remove` (a pill's onRemove, with its tag).
 */
import { Pill as MPill, PillsInput as MPillsInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, focus, key, type State, type Step, type } from "./behavior.ts"
import { m } from "./parity.ts"
import { Pill, PillGroup } from "../src/components/Pill.ts"
import { PillsInput, PillsInputField } from "../src/components/PillsInput.ts"

const pills = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly field?: Record<string, unknown>; readonly pill?: Record<string, unknown>; readonly tags?: ReadonlyArray<string> } = {}
) => {
  const tags = options.tags ?? ["one", "two"]
  const initial: State = { text: "" }
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(
        MPillsInput,
        { label: "Tags", ...props },
        m(
          MPill.Group,
          null,
          ...tags.map((tag) => m(MPill, { key: tag, withRemoveButton: true, onRemove: () => set("remove")(tag), ...options.pill }, tag)),
          m(MPillsInput.Field, {
            placeholder: "Add",
            value: s.text,
            onChange: (event: any) => set("text")(event.currentTarget.value),
            ...options.field
          })
        )
      ),
    port: (_M, h, s, set) =>
      PillsInput(h, {
        label: "Tags",
        ...(props as any),
        children: (pillsInput: any) =>
          PillGroup(h, { size: pillsInput.size as string }).children(
            tags.map((tag) =>
              Pill(h, {
                withRemoveButton: true,
                onRemove: set("remove")(tag),
                group: { size: pillsInput.size as string },
                ...(options.pill as any)
              }).children(tag)
            ),
            PillsInputField(h, { pillsInput, placeholder: "Add", value: s.text as string, onChange: set("text"), ...(options.field as any) })
          )
      }),
    steps,
    keep: ARIA_STATES
  })
}

const box = ".mantine-PillsInput-input"
const field = ".mantine-PillsInputField-field"

describe("PillsInput behavior", () => {
  it.live("a press on the box focuses the field", () => pills({}, [click(box)]))
  it.live("a press on a pill focuses the field", () => pills({}, [click(".mantine-Pill-label", 1)]))
  it.live("a press on the label focuses the field", () => pills({}, [click("label")]))
  it.live("typing", () => pills({}, [focus(field), type("abc"), key("Backspace")]))
  it.live("a pill's remove button asks to remove it, focus stays", () => pills({}, [focus(field), click(".mantine-Pill-remove", 1)]))
  it.live("a remove press from outside doesn't focus the field", () => pills({}, [click(".mantine-Pill-remove", 0)]))
  it.live("blur", () => pills({}, [click(box), blur()]))
  it.live("disabled: the box press doesn't focus a disabled field", () => pills({ disabled: true }, [click(box), type("x")]))
  it.live("a disabled pill's remove button", () => pills({}, [click(".mantine-Pill-remove", 0)], { pill: { disabled: true } }))
  it.live("a read-only field", () => pills({}, [click(box), type("x")], { field: { readOnly: true } }))
  it.live("a pointer field", () => pills({}, [click(field), type("x")], { field: { pointer: true } }))
  it.live("no pills", () => pills({}, [click(box), type("x")], { tags: [] }))
})
