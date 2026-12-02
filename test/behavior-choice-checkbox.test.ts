// @vitest-environment happy-dom
import { Checkbox as MCheckbox } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickText, focus, hover, key, unhover } from "./behavior.ts"
import { m } from "./parity.ts"

const toggle = (set: (key: string) => (...args: ReadonlyArray<unknown>) => any, name: string) => (e: any) =>
  set(name)(e.currentTarget.checked)

describe("Checkbox behavior", () => {
  it.live("press, Space and the label toggle it; Tab leaves", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) =>
        m("div", null, m(MCheckbox, { label: "I agree", description: "Terms", checked: s.checked, onChange: toggle(set, "checked") }), m("button", null, "after")),
      port: (M, h, s, set) =>
        h.div.children(
          M.Checkbox(h, { label: "I agree", description: "Terms", checked: s.checked as boolean, onChange: set("checked") }),
          h.button.children("after")
        ),
      steps: [click("input"), key(" "), key(" "), clickText("I agree", "label"), key("Tab"), key("Tab", { shiftKey: true }), key("Enter"), blur()],
      keep: ARIA_STATES
    }))

  it.live("starts checked, with label on the left, error and the outline variant", () =>
    behaviorParity({
      initial: { checked: true },
      mantine: (s, set) =>
        m(MCheckbox, { label: "Left", labelPosition: "left", error: "Required", variant: "outline", color: "grape", checked: s.checked, onChange: toggle(set, "checked") }),
      port: (M, h, s, set) =>
        M.Checkbox(h, { label: "Left", labelPosition: "left", error: "Required", variant: "outline", color: "grape", checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), click("input"), clickText("Left", "label")],
      keep: ARIA_STATES
    }))

  it.live("indeterminate stays across presses while the caller keeps it", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MCheckbox, { label: "Some", checked: s.checked, indeterminate: true, onChange: toggle(set, "checked") }),
      port: (M, h, s, set) => M.Checkbox(h, { label: "Some", checked: s.checked as boolean, indeterminate: true, onChange: set("checked") }),
      steps: [click("input"), click("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("disabled: press, label and Space change nothing", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MCheckbox, { label: "Off", disabled: true, checked: s.checked, onChange: toggle(set, "checked") }),
      port: (M, h, s, set) => M.Checkbox(h, { label: "Off", disabled: true, checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), clickText("Off", "label"), focus("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("readOnly: press, label and Space change nothing", () =>
    behaviorParity({
      initial: { checked: true },
      mantine: (s, set) => m(MCheckbox, { label: "Locked", readOnly: true, checked: s.checked, onChange: toggle(set, "checked") }),
      port: (M, h, s, set) => M.Checkbox(h, { label: "Locked", readOnly: true, checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), clickText("Locked", "label"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a caller that refuses the change keeps the box as it was", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MCheckbox, { label: "Refused", checked: s.checked, onChange: (e: any) => set("asked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Checkbox(h, { label: "Refused", checked: s.checked as boolean, onChange: set("asked") }),
      steps: [click("input"), key(" "), clickText("Refused", "label")],
      keep: ARIA_STATES
    }))

  it.live("checked without onChange stays as given", () =>
    behaviorParity({
      initial: {},
      mantine: () => m(MCheckbox, { label: "Fixed", checked: true, onChange: undefined }),
      port: (M, h) => M.Checkbox(h, { label: "Fixed", checked: true }),
      steps: [click("input"), key(" "), clickText("Fixed", "label")],
      keep: ARIA_STATES
    }))

  it.live("hover changes nothing", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MCheckbox, { label: "Hover", checked: s.checked, onChange: toggle(set, "checked") }),
      port: (M, h, s, set) => M.Checkbox(h, { label: "Hover", checked: s.checked as boolean, onChange: set("checked") }),
      steps: [hover("input"), unhover("input")],
      keep: ARIA_STATES
    }))
})

describe("Checkbox.Group behavior", () => {
  const items = ["react", "svelte", "vue", "angular"]

  it.live("presses add and remove values in press order; the hidden input follows", () =>
    behaviorParity({
      initial: { value: ["svelte"] },
      mantine: (s, set) =>
        m(MCheckbox.Group, { label: "Frameworks", description: "Pick", name: "fw", value: s.value, onChange: set("value") }, ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v }))),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Frameworks",
          description: "Pick",
          name: "fw",
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v) }))
        }),
      steps: [click("input", 2), click("input", 0), click("input", 1), clickText("angular", "label"), focus("input", 0), key(" "), key("Tab"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("the hidden input joins the values with the separator", () =>
    behaviorParity({
      initial: { value: [] },
      mantine: (s, set) =>
        m(
          MCheckbox.Group,
          { label: "Joined", name: "joined", hiddenInputValuesSeparator: "|", hiddenInputProps: { "data-hidden": "yes" }, value: s.value, onChange: set("value") },
          ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v }))
        ),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Joined",
          name: "joined",
          hiddenInputValuesSeparator: "|",
          hiddenInputProps: { "data-hidden": "yes" },
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v) }))
        }),
      steps: [click("input", 3), click("input", 1), click("input", 3)],
      keep: ["name"]
    }))

  it.live("maxSelectedValues disables the rest once reached, and frees them again", () =>
    behaviorParity({
      initial: { value: [] },
      mantine: (s, set) =>
        m(MCheckbox.Group, { label: "Two at most", maxSelectedValues: 2, value: s.value, onChange: set("value") }, ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v }))),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Two at most",
          maxSelectedValues: 2,
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v) }))
        }),
      steps: [click("input", 0), click("input", 1), click("input", 2), clickText("vue", "label"), click("input", 0), click("input", 3)],
      keep: ARIA_STATES
    }))

  it.live("a disabled group ignores presses", () =>
    behaviorParity({
      initial: { value: ["react"] },
      mantine: (s, set) =>
        m(MCheckbox.Group, { label: "Off", disabled: true, value: s.value, onChange: set("value") }, ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v }))),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Off",
          disabled: true,
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v) }))
        }),
      steps: [click("input", 0), click("input", 1), clickText("vue", "label")],
      keep: ARIA_STATES
    }))

  it.live("a readOnly group ignores presses and keeps its boxes", () =>
    behaviorParity({
      initial: { value: ["react"] },
      mantine: (s, set) =>
        m(MCheckbox.Group, { label: "Locked", readOnly: true, value: s.value, onChange: set("value") }, ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v }))),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Locked",
          readOnly: true,
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v) }))
        }),
      steps: [click("input", 0), click("input", 1), focus("input", 2), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a readOnly checkbox in a group keeps its state", () =>
    behaviorParity({
      initial: { value: ["vue"] },
      mantine: (s, set) =>
        m(MCheckbox.Group, { label: "Some locked", value: s.value, onChange: set("value") }, ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v, readOnly: v === "vue" || v === "react" }))),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Some locked",
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v), readOnly: v === "vue" || v === "react" }))
        }),
      steps: [click("input", 0), click("input", 2), click("input", 1)],
      keep: ARIA_STATES
    }))

  it.live("one disabled item in a group is skipped", () =>
    behaviorParity({
      initial: { value: [] },
      mantine: (s, set) =>
        m(
          MCheckbox.Group,
          { label: "Mixed", value: s.value, onChange: set("value"), size: "lg" },
          ...items.map((v) => m(MCheckbox, { key: v, value: v, label: v, disabled: v === "svelte" }))
        ),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Mixed",
          size: "lg",
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => items.map((v) => M.Checkbox(h, { label: v, ...group.item(v), ...(v === "svelte" ? { disabled: true } : {}) }))
        }),
      steps: [click("input", 1), click("input", 0), focus("input", 0), key("Tab"), key(" ")],
      keep: ARIA_STATES
    }))
})

describe("Checkbox.Card behavior", () => {
  it.live("press, Enter and Space toggle a card; the indicator follows", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) =>
        m(
          MCheckbox.Card,
          { checked: s.checked, onChange: set("checked"), radius: "md" },
          m(MCheckbox.Indicator, null),
          m("span", null, "Card")
        ),
      port: (M, h, s, set) =>
        M.CheckboxCard(h, { checked: s.checked as boolean, onChange: set("checked"), radius: "md" }).children(
          M.CheckboxIndicator(h, { checked: s.checked as boolean }),
          h.span.children("Card")
        ),
      steps: [click("button"), key("Enter"), key(" "), clickText("Card", "span"), blur()],
      keep: ARIA_STATES
    }))

  it.live("an indeterminate card shows mixed and reports checked", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) =>
        m(MCheckbox.Card, { checked: s.checked, indeterminate: true, onChange: set("checked") }, m(MCheckbox.Indicator, { indeterminate: true }), "Mixed"),
      port: (M, h, s, set) =>
        M.CheckboxCard(h, { checked: s.checked as boolean, indeterminate: true, onChange: set("checked") }).children(
          M.CheckboxIndicator(h, { checked: s.checked as boolean, indeterminate: true }),
          "Mixed"
        ),
      steps: [click("button"), click("button")],
      keep: ARIA_STATES
    }))

  it.live("a disabled card ignores presses and keys", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) =>
        m(MCheckbox.Card, { checked: s.checked, disabled: true, onChange: set("checked") }, m(MCheckbox.Indicator, { disabled: true }), "Off"),
      port: (M, h, s, set) =>
        M.CheckboxCard(h, { checked: s.checked as boolean, disabled: true, onChange: set("checked") }).children(
          M.CheckboxIndicator(h, { checked: s.checked as boolean, disabled: true }),
          "Off"
        ),
      steps: [click("button"), focus("button"), key("Enter"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("cards in a group add and remove their values", () =>
    behaviorParity({
      initial: { value: ["b"] },
      mantine: (s, set) =>
        m(
          MCheckbox.Group,
          { label: "Plans", value: s.value, onChange: set("value") },
          ...["a", "b", "c"].map((v) => m(MCheckbox.Card, { key: v, value: v }, m(MCheckbox.Indicator, null), `Plan ${v}`))
        ),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Plans",
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) =>
            ["a", "b", "c"].map((v) =>
              M.CheckboxCard(h, group.item(v)).children(M.CheckboxIndicator(h, { checked: group.item(v).checked }), `Plan ${v}`)
            )
        }),
      steps: [click("button", 0), click("button", 1), key("Tab"), key(" "), key("Enter")],
      keep: ARIA_STATES
    }))

  it.live("cards in a group with maxSelectedValues: the group refuses the extra one", () =>
    behaviorParity({
      initial: { value: ["a"] },
      mantine: (s, set) =>
        m(
          MCheckbox.Group,
          { label: "One", maxSelectedValues: 1, value: s.value, onChange: set("value") },
          ...["a", "b"].map((v) => m(MCheckbox.Card, { key: v, value: v }, `Plan ${v}`))
        ),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "One",
          maxSelectedValues: 1,
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => ["a", "b"].map((v) => M.CheckboxCard(h, group.item(v)).children(`Plan ${v}`))
        }),
      steps: [click("button", 1), click("button", 0), click("button", 1)],
      keep: ARIA_STATES
    }))

  // Mantine's card takes only its own `disabled`: a disabled group's cards stay pressable, and the group takes the change.
  it.live("cards in a disabled group stay pressable, as Mantine's", () =>
    behaviorParity({
      initial: { value: [] },
      mantine: (s, set) =>
        m(
          MCheckbox.Group,
          { label: "Off", disabled: true, value: s.value, onChange: set("value") },
          ...["a", "b"].map((v) => m(MCheckbox.Card, { key: v, value: v }, `Plan ${v}`)),
          m(MCheckbox, { value: "c", label: "c" })
        ),
      port: (M, h, s, set) =>
        M.CheckboxGroup(h, {
          label: "Off",
          disabled: true,
          value: s.value as ReadonlyArray<string>,
          onChange: set("value"),
          children: (group) => [
            ...["a", "b"].map((v) => M.CheckboxCard(h, group.item(v)).children(`Plan ${v}`)),
            M.Checkbox(h, { label: "c", ...group.item("c") })
          ]
        }),
      steps: [click("button", 1), click("input", 0)],
      keep: ARIA_STATES
    }))

  it.live("Tab walks through the boxes", () =>
    behaviorParity({
      initial: { a: false, b: true },
      mantine: (s, set) =>
        m("div", null, m(MCheckbox, { label: "A", checked: s.a, onChange: toggle(set, "a") }), m(MCheckbox, { label: "B", checked: s.b, onChange: toggle(set, "b") })),
      port: (M, h, s, set) =>
        h.div.children(
          M.Checkbox(h, { label: "A", checked: s.a as boolean, onChange: set("a") }),
          M.Checkbox(h, { label: "B", checked: s.b as boolean, onChange: set("b") })
        ),
      steps: [focus("input"), key(" "), key("Tab"), key(" "), key("Tab", { shiftKey: true })],
      keep: ARIA_STATES
    }))
})
