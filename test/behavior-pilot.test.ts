// @vitest-environment happy-dom
import { Checkbox as MCheckbox, Select as MSelect, Tabs as MTabs, TextInput as MTextInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, clickText, key, type } from "./behavior.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { m } from "./parity.ts"

describe("behavior parity pilot", () => {
  it.live("Checkbox: press and Space toggle it", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MCheckbox, { label: "I agree", checked: s.checked, onChange: (e: any) => set("checked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Checkbox(h, { label: "I agree", checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), key(" "), clickText("I agree", "label")],
      keep: ARIA_STATES
    }))

  it.live("Select: open, move, pick with the keyboard", () =>
    behaviorParity({
      initial: { value: null, opened: false },
      mantine: (s, set) =>
        m(MSelect, { label: "Framework", data: ["React", "Svelte", "Vue"], value: s.value, onChange: set("value") }),
      port: (M, h, s, set, put) =>
        M.Select(h, {
          label: "Framework",
          data: ["React", "Svelte", "Vue"],
          value: s.value as string | null,
          onChange: set("value"),
          dropdownOpened: s.opened as boolean,
          onDropdownOpen: put("opened", true),
          onDropdownClose: put("opened", false),
          comboboxProps: { withinPortal: false }
        }),
      steps: [click(".mantine-Select-input"), key("ArrowDown"), key("ArrowDown"), key("Enter")],
      project: comboboxParity
    }))

  it.live("Tabs: arrows move and activate", () =>
    behaviorParity({
      initial: { tab: "a" },
      mantine: (s, set) =>
        m(
          MTabs,
          { value: s.tab, onChange: set("tab") },
          m(MTabs.List, null, m(MTabs.Tab, { value: "a" }, "A"), m(MTabs.Tab, { value: "b" }, "B"), m(MTabs.Tab, { value: "c" }, "C")),
          m(MTabs.Panel, { value: "a" }, "Panel A"),
          m(MTabs.Panel, { value: "b" }, "Panel B"),
          m(MTabs.Panel, { value: "c" }, "Panel C")
        ),
      port: (M, h, s, set) =>
        M.Tabs(h, {
          value: s.tab as string,
          onChange: set("tab"),
          view: (tabs) => [
            tabs.list().children(tabs.tab({ value: "a" }).children("A"), tabs.tab({ value: "b" }).children("B"), tabs.tab({ value: "c" }).children("C")),
            tabs.panel({ value: "a" }).children("Panel A"),
            tabs.panel({ value: "b" }).children("Panel B"),
            tabs.panel({ value: "c" }).children("Panel C")
          ]
        }),
      steps: [click("[role=tab]", 1), key("ArrowRight"), key("ArrowRight"), key("Home")],
      keep: ARIA_STATES
    }))

  it.live("TextInput: typing", () =>
    behaviorParity({
      initial: { v: "" },
      mantine: (s, set) => m(MTextInput, { label: "Name", value: s.v, onChange: (e: any) => set("v")(e.currentTarget.value) }),
      port: (M, h, s, set) => M.TextInput(h, { label: "Name", value: s.v as string, onChange: set("v") }),
      steps: [type("abc", "input"), key("Backspace")]
    }))
})
