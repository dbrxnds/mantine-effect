// @vitest-environment happy-dom
/**
 * Behavior parity of NativeSelect (see `test/behavior.ts`). Both sides report
 * `value` (onChange's value), `focused` and `blurred` (onFocus, onBlur).
 */
import { NativeSelect as MNativeSelect } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, focus, type State, step, type Step } from "./behavior.ts"
import { m } from "./parity.ts"
import { NativeSelect } from "../src/components/NativeSelect.ts"

const data = ["React", { value: "vue", label: "Vue" }, { value: "ng", label: "Angular", disabled: true }]
const groups = [{ group: "Front", items: ["React", "Vue"] }, { group: "Back", items: [{ value: "go", label: "Go" }] }]

const native = (props: Record<string, unknown>, steps: ReadonlyArray<Step>, value = "React") => {
  const initial: State = { value }
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MNativeSelect, {
        label: "Framework",
        data,
        ...props,
        value: s.value,
        onChange: (event: any) => set("value")(event.currentTarget.value),
        onFocus: () => set("focused")(true),
        onBlur: () => set("blurred")(true)
      }),
    port: (_M, h, s, set) =>
      NativeSelect(h, {
        label: "Framework",
        data,
        ...(props as any),
        value: s.value as string,
        onChange: set("value"),
        onFocus: set("focused")(true),
        onBlur: set("blurred")(true)
      }),
    steps,
    keep: ARIA_STATES
  })
}

/** The user picks the option with `value` in the focused select: the browser sets it, then sends `input` and `change`. */
const choose = (value: string): Step =>
  step(`choose ${JSON.stringify(value)}`, (root) => {
    const select = root.querySelector("select")!
    if (document.activeElement !== select) select.focus()
    if (select.disabled) return
    select.value = value
    select.dispatchEvent(new Event("input", { bubbles: true }))
    select.dispatchEvent(new Event("change", { bubbles: true }))
  })

describe("NativeSelect behavior", () => {
  it.live("picking an option asks for its value", () => native({}, [choose("vue")]))
  it.live("picking from a group", () => native({ data: groups }, [choose("go")]))
  it.live("focus and blur", () => native({}, [focus("select"), blur()]))
  it.live("a press on the label focuses the select", () => native({}, [click("label")]))
  it.live("a controlled value the caller keeps", () => native({}, [choose("vue"), choose("React")], "vue"))
  it.live("disabled", () => native({ disabled: true }, [click("select"), choose("vue")]))
  it.live("an error", () => native({ error: "Required" }, [choose("vue")]))
})
