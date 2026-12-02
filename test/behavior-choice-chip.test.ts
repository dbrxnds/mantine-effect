// @vitest-environment happy-dom
import { Chip as MChip } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickText, focus, key } from "./behavior.ts"
import { m } from "./parity.ts"

const sizes = ["xs", "md", "xl"]

describe("Chip behavior", () => {
  it.live("press, label and Space toggle it; the check icon follows", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MChip, { checked: s.checked, onChange: set("checked"), color: "teal" }, "Awesome"),
      port: (M, h, s, set) => M.Chip(h, { checked: s.checked as boolean, onChange: set("checked"), color: "teal" }).children("Awesome"),
      steps: [click("input"), clickText("Awesome", "span"), click("label"), key(" "), blur()],
      keep: ARIA_STATES
    }))

  it.live("variants and icons: outline with a custom icon, light without one", () =>
    behaviorParity({
      initial: { a: false, b: true },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MChip, { id: "a", variant: "outline", icon: m("b", null, "*"), checked: s.a, onChange: set("a") }, "A"),
          m(MChip, { id: "b", variant: "light", icon: null, checked: s.b, onChange: set("b") }, "B")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.Chip(h, { id: "a", variant: "outline", icon: h.b.children("*"), checked: s.a as boolean, onChange: set("a") }).children("A"),
          M.Chip(h, { id: "b", variant: "light", icon: null, checked: s.b as boolean, onChange: set("b") }).children("B")
        ),
      steps: [click("input", 0), click("input", 1), click("input", 0), click("input", 1)],
      keep: ARIA_STATES
    }))

  it.live("disabled: nothing toggles", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MChip, { disabled: true, checked: s.checked, onChange: set("checked") }, "Off"),
      port: (M, h, s, set) => M.Chip(h, { disabled: true, checked: s.checked as boolean, onChange: set("checked") }).children("Off"),
      steps: [click("input"), clickText("Off", "span"), focus("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("readOnly: nothing toggles", () =>
    behaviorParity({
      initial: { checked: true },
      mantine: (s, set) => m(MChip, { readOnly: true, checked: s.checked, onChange: set("checked") }, "Locked"),
      port: (M, h, s, set) => M.Chip(h, { readOnly: true, checked: s.checked as boolean, onChange: set("checked") }).children("Locked"),
      steps: [click("input"), clickText("Locked", "span"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a radio chip reports becoming checked once", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MChip, { type: "radio", checked: s.checked, onChange: set("checked") }, "Radio"),
      port: (M, h, s, set) => M.Chip(h, { type: "radio", checked: s.checked as boolean, onChange: set("checked") }).children("Radio"),
      steps: [click("input"), click("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("checked without onChange stays as given", () =>
    behaviorParity({
      initial: {},
      mantine: () => m(MChip, { checked: true, onChange: undefined }, "Fixed"),
      port: (M, h) => M.Chip(h, { checked: true }).children("Fixed"),
      steps: [click("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a caller that refuses keeps it as it was", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MChip, { checked: s.checked, onChange: set("asked") }, "Refused"),
      port: (M, h, s, set) => M.Chip(h, { checked: s.checked as boolean, onChange: set("asked") }).children("Refused"),
      steps: [click("input"), clickText("Refused", "span")],
      keep: ARIA_STATES
    }))
})

describe("Chip.Group behavior", () => {
  it.live("single: presses pick one value; pressing the picked one does nothing", () =>
    behaviorParity({
      initial: { value: "md" },
      mantine: (s, set) => m(MChip.Group, { value: s.value, onChange: set("value") }, m("div", null, ...sizes.map((v) => m(MChip, { key: v, value: v }, v)))),
      port: (M, h, s, set) =>
        h.div.children(M.ChipGroup(h, { value: s.value as string, onChange: set("value"), children: (g) => sizes.map((v) => M.Chip(h, g.item(v)).children(v)) })),
      steps: [click("input", 0), click("input", 0), clickText("xl", "span"), focus("input", 1), key(" "), key(" "), key("Tab")],
      keep: ARIA_STATES
    }))

  it.live("single, starting empty", () =>
    behaviorParity({
      initial: { value: null },
      mantine: (s, set) => m(MChip.Group, { value: s.value, onChange: set("value") }, m("div", null, ...sizes.map((v) => m(MChip, { key: v, value: v }, v)))),
      port: (M, h, s, set) =>
        h.div.children(M.ChipGroup(h, { value: s.value as string | null, onChange: set("value"), children: (g) => sizes.map((v) => M.Chip(h, g.item(v)).children(v)) })),
      steps: [click("input", 2), click("input", 1)],
      keep: ARIA_STATES
    }))

  it.live("multiple: presses add and remove values in press order", () =>
    behaviorParity({
      initial: { value: ["md"] },
      mantine: (s, set) =>
        m(MChip.Group, { multiple: true, value: s.value, onChange: set("value") }, m("div", null, ...sizes.map((v) => m(MChip, { key: v, value: v }, v)))),
      port: (M, h, s, set) =>
        h.div.children(
          M.ChipGroup(h, {
            multiple: true,
            value: s.value as ReadonlyArray<string>,
            onChange: set("value"),
            children: (g) => sizes.map((v) => M.Chip(h, g.item(v)).children(v))
          })
        ),
      steps: [click("input", 2), click("input", 0), click("input", 1), clickText("xl", "span"), focus("input", 0), key(" "), key("Tab"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a disabled chip in a group is skipped", () =>
    behaviorParity({
      initial: { value: ["md"] },
      mantine: (s, set) =>
        m(
          MChip.Group,
          { multiple: true, value: s.value, onChange: set("value") },
          m("div", null, ...sizes.map((v) => m(MChip, { key: v, value: v, disabled: v === "xs" }, v)))
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.ChipGroup(h, {
            multiple: true,
            value: s.value as ReadonlyArray<string>,
            onChange: set("value"),
            children: (g) => sizes.map((v) => M.Chip(h, { ...g.item(v), disabled: v === "xs" }).children(v))
          })
        ),
      steps: [click("input", 0), click("input", 2)],
      keep: ARIA_STATES
    }))

  it.live("a readOnly chip in a group keeps the value", () =>
    behaviorParity({
      initial: { value: "md" },
      mantine: (s, set) =>
        m(MChip.Group, { value: s.value, onChange: set("value") }, m("div", null, ...sizes.map((v) => m(MChip, { key: v, value: v, readOnly: v === "xl" }, v)))),
      port: (M, h, s, set) =>
        h.div.children(
          M.ChipGroup(h, {
            value: s.value as string,
            onChange: set("value"),
            children: (g) => sizes.map((v) => M.Chip(h, { ...g.item(v), readOnly: v === "xl" }).children(v))
          })
        ),
      steps: [click("input", 2), click("input", 0)],
      keep: ARIA_STATES
    }))
})
