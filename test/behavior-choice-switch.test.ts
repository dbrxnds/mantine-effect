// @vitest-environment happy-dom
import { Switch as MSwitch } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickText, focus, key } from "./behavior.ts"
import { m } from "./parity.ts"

const checkedOf = (set: any, name: string) => (e: any) => set(name)(e.currentTarget.checked)

describe("Switch behavior", () => {
  it.live("press, Space and the label (the body is a label) toggle it; the track label follows", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) =>
        m(MSwitch, { label: "Dark mode", description: "Theme", onLabel: "ON", offLabel: "OFF", checked: s.checked, onChange: checkedOf(set, "checked") }),
      port: (M, h, s, set) =>
        M.Switch(h, { label: "Dark mode", description: "Theme", onLabel: "ON", offLabel: "OFF", checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), key(" "), clickText("Dark mode", "span"), clickText("ON", "span"), blur()],
      keep: ARIA_STATES
    }))

  it.live("thumb icon, label on the left, error and size", () =>
    behaviorParity({
      initial: { checked: true },
      mantine: (s, set) =>
        m(MSwitch, { label: "Left", labelPosition: "left", error: "Bad", size: "lg", thumbIcon: m("b", null, "i"), checked: s.checked, onChange: checkedOf(set, "checked") }),
      port: (M, h, s, set) =>
        M.Switch(h, { label: "Left", labelPosition: "left", error: "Bad", size: "lg", thumbIcon: h.b.children("i"), checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), click("input")],
      keep: ARIA_STATES
    }))

  it.live("disabled: nothing toggles", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MSwitch, { label: "Off", disabled: true, checked: s.checked, onChange: checkedOf(set, "checked") }),
      port: (M, h, s, set) => M.Switch(h, { label: "Off", disabled: true, checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), clickText("Off", "span"), focus("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("readOnly: nothing toggles", () =>
    behaviorParity({
      initial: { checked: true },
      mantine: (s, set) => m(MSwitch, { label: "Locked", readOnly: true, checked: s.checked, onChange: checkedOf(set, "checked") }),
      port: (M, h, s, set) => M.Switch(h, { label: "Locked", readOnly: true, checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), clickText("Locked", "span"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("checked without onChange stays as given", () =>
    behaviorParity({
      initial: {},
      mantine: () => m(MSwitch, { label: "Fixed", onLabel: "on", offLabel: "off", checked: true, onChange: undefined }),
      port: (M, h) => M.Switch(h, { label: "Fixed", onLabel: "on", offLabel: "off", checked: true }),
      steps: [click("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a caller that refuses keeps it as it was", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MSwitch, { label: "Refused", onLabel: "on", offLabel: "off", checked: s.checked, onChange: checkedOf(set, "asked") }),
      port: (M, h, s, set) => M.Switch(h, { label: "Refused", onLabel: "on", offLabel: "off", checked: s.checked as boolean, onChange: set("asked") }),
      steps: [click("input"), key(" ")],
      keep: ARIA_STATES
    }))
})

describe("Switch.Group behavior", () => {
  const items = ["email", "sms", "push"]
  const group = (props: Record<string, unknown>, disabledItem?: string) => ({
    mantine: (s: any, set: any) =>
      m(
        MSwitch.Group,
        { label: "Notify", value: s.value, onChange: set("value"), ...props },
        ...items.map((v) => m(MSwitch, { key: v, value: v, label: v, ...(v === disabledItem ? { disabled: true } : {}) }))
      ),
    port: (M: any, h: any, s: any, set: any) =>
      M.SwitchGroup(h, {
        label: "Notify",
        value: s.value,
        onChange: set("value"),
        ...props,
        children: (g: any) => items.map((v) => M.Switch(h, { label: v, ...g.item(v), ...(v === disabledItem ? { disabled: true } : {}) }))
      })
  })

  it.live("presses add and remove values", () =>
    behaviorParity({
      initial: { value: [] },
      ...group({ name: "notify", size: "sm" }),
      steps: [click("input", 2), click("input", 0), clickText("sms", "span"), click("input", 2), focus("input", 0), key(" "), key("Tab"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("maxSelectedValues disables the rest", () =>
    behaviorParity({
      initial: { value: ["sms"] },
      ...group({ maxSelectedValues: 2 }),
      steps: [click("input", 0), click("input", 2), click("input", 1), click("input", 2)],
      keep: ARIA_STATES
    }))

  it.live("a disabled group ignores presses", () =>
    behaviorParity({
      initial: { value: ["sms"] },
      ...group({ disabled: true }),
      steps: [click("input", 0), click("input", 1)],
      keep: ARIA_STATES
    }))

  it.live("a readOnly group keeps its value", () =>
    behaviorParity({
      initial: { value: ["sms"] },
      ...group({ readOnly: true }),
      steps: [click("input", 0), click("input", 1), focus("input", 2), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("one disabled switch in a group", () =>
    behaviorParity({
      initial: { value: [] },
      ...group({}, "sms"),
      steps: [click("input", 1), click("input", 2)],
      keep: ARIA_STATES
    }))
})
