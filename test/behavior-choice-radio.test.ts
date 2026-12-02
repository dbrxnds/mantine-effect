// @vitest-environment happy-dom
import { DirectionProvider, Radio as MRadio } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, click, clickText, focus, key, type Step, step } from "./behavior.ts"
import { m } from "./parity.ts"

/**
 * A browser's arrow keys in a group of native radios (happy-dom has none):
 * keydown on the focused radio, then, unless prevented, focus and check the
 * next enabled radio of the same name (wrapping), as a click does, and keyup.
 */
const radioArrow = (keyName: "ArrowDown" | "ArrowUp" | "ArrowRight" | "ArrowLeft"): Step =>
  step(`radio ${keyName}`, () => {
    const current = document.activeElement as HTMLInputElement
    const init = { key: keyName, code: keyName, bubbles: true, cancelable: true }
    if (current.dispatchEvent(new KeyboardEvent("keydown", init))) {
      const radios = (Array.from(document.querySelectorAll(`input[type=radio]`)) as Array<HTMLInputElement>)
        .filter((radio) => radio.name === current.name && !radio.disabled)
      const delta = keyName === "ArrowDown" || keyName === "ArrowRight" ? 1 : -1
      const next = radios[(radios.indexOf(current) + delta + radios.length) % radios.length]!
      next.focus()
      next.click()
    }
    ;(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keyup", init))
  })

const plans = ["free", "pro", "team", "enterprise"]

describe("Radio behavior", () => {
  it.live("a lone radio reports becoming checked, once", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MRadio, { label: "Accept", description: "Once", checked: s.checked, onChange: (e: any) => set("checked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Radio(h, { label: "Accept", description: "Once", checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), click("input"), key(" "), clickText("Accept", "label"), blur()],
      keep: ARIA_STATES
    }))

  it.live("a lone radio Space checks it", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MRadio, { label: "Accept", labelPosition: "left", checked: s.checked, onChange: (e: any) => set("checked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Radio(h, { label: "Accept", labelPosition: "left", checked: s.checked as boolean, onChange: set("checked") }),
      steps: [focus("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a disabled radio ignores presses", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MRadio, { label: "Off", disabled: true, checked: s.checked, onChange: (e: any) => set("checked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Radio(h, { label: "Off", disabled: true, checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), clickText("Off", "label"), focus("input"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("a readOnly radio stays unchecked", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MRadio, { label: "Locked", readOnly: true, checked: s.checked, onChange: (e: any) => set("checked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Radio(h, { label: "Locked", readOnly: true, checked: s.checked as boolean, onChange: set("checked") }),
      steps: [click("input"), clickText("Locked", "label"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("unchecked without onChange stays unchecked", () =>
    behaviorParity({
      initial: {},
      mantine: () => m(MRadio, { label: "Fixed", checked: false, onChange: undefined }),
      port: (M, h) => M.Radio(h, { label: "Fixed", checked: false }),
      steps: [click("input"), clickText("Fixed", "label")],
      keep: ARIA_STATES
    }))

  it.live("a caller that refuses the change keeps the radio unchecked", () =>
    behaviorParity({
      initial: { checked: false },
      mantine: (s, set) => m(MRadio, { label: "Refused", checked: s.checked, onChange: (e: any) => set("asked")(e.currentTarget.checked) }),
      port: (M, h, s, set) => M.Radio(h, { label: "Refused", checked: s.checked as boolean, onChange: set("asked") }),
      steps: [click("input"), clickText("Refused", "label")],
      keep: ARIA_STATES
    }))
})

describe("Radio.Group behavior", () => {
  const group = (props: Record<string, unknown>, disabledItem?: string) => ({
    mantine: (s: any, set: any) =>
      m(
        MRadio.Group,
        { label: "Plan", description: "Pick one", value: s.value, onChange: set("value"), ...props },
        ...plans.map((v) => m(MRadio, { key: v, value: v, label: v, ...(v === disabledItem ? { disabled: true } : {}) }))
      ),
    port: (M: any, h: any, s: any, set: any) =>
      M.RadioGroup(h, {
        label: "Plan",
        description: "Pick one",
        value: s.value,
        onChange: set("value"),
        ...props,
        children: (g: any) => plans.map((v) => M.Radio(h, { label: v, ...g.item(v), ...(v === disabledItem ? { disabled: true } : {}) }))
      })
  })

  it.live("presses and labels pick one value", () =>
    behaviorParity({
      initial: { value: null },
      ...group({}),
      steps: [click("input", 1), click("input", 1), click("input", 3), clickText("free", "label"), key(" ")],
      keep: ARIA_STATES
    }))

  it.live("the arrow keys move the checked radio, wrapping", () =>
    behaviorParity({
      initial: { value: "pro" },
      ...group({ size: "lg" }),
      steps: [
        focus("input", 1),
        radioArrow("ArrowDown"),
        radioArrow("ArrowDown"),
        radioArrow("ArrowDown"),
        radioArrow("ArrowUp"),
        radioArrow("ArrowRight"),
        radioArrow("ArrowLeft"),
        key("Tab")
      ],
      keep: ARIA_STATES
    }))

  it.live("the arrow keys skip a disabled radio", () =>
    behaviorParity({
      initial: { value: "free" },
      ...group({}, "pro"),
      steps: [focus("input", 0), radioArrow("ArrowDown"), radioArrow("ArrowUp"), click("input", 1)],
      keep: ARIA_STATES
    }))

  it.live("a disabled group ignores presses", () =>
    behaviorParity({
      initial: { value: "pro" },
      ...group({ disabled: true }),
      steps: [click("input", 0), clickText("team", "label"), click("input", 1)],
      keep: ARIA_STATES
    }))

  it.live("a readOnly group keeps its value", () =>
    behaviorParity({
      initial: { value: "pro" },
      ...group({ readOnly: true }),
      steps: [click("input", 0), clickText("team", "label"), focus("input", 1), radioArrow("ArrowDown")],
      keep: ARIA_STATES
    }))

  it.live("a group with an error", () =>
    behaviorParity({
      initial: { value: null },
      ...group({ error: "Pick a plan", withAsterisk: true }),
      steps: [click("input", 2)],
      keep: ARIA_STATES
    }))

  // Mantine's Radio takes `ctx.disabled ?? disabled`: a group's `disabled={false}` enables an item that disables itself.
  it.live("the group's disabled wins over a radio's own", () =>
    behaviorParity({
      initial: { value: null },
      ...group({ disabled: false }, "pro"),
      steps: [click("input", 1)],
      keep: ARIA_STATES
    }))
})

describe("Radio.Card behavior", () => {
  const cards = (props: Record<string, unknown>, cardProps: (v: string) => Record<string, unknown> = () => ({})) => ({
    mantine: (s: any, set: any) =>
      m(
        MRadio.Group,
        { label: "Plan", value: s.value, onChange: set("value"), ...props },
        ...plans.map((v) =>
          m(MRadio.Card, { key: v, value: v, ...cardProps(v) }, m(MRadio.Indicator, { checked: s.value === v }), m("span", null, v))
        )
      ),
    port: (M: any, h: any, s: any, set: any) =>
      M.RadioGroup(h, {
        label: "Plan",
        value: s.value,
        onChange: set("value"),
        ...props,
        children: (g: any) =>
          plans.map((v) =>
            M.RadioCard(h, { ...g.item(v), ...cardProps(v) }).children(M.RadioIndicator(h, { checked: s.value === v }), h.span.children(v))
          )
      })
  })

  it.live("presses, Enter and Space pick a card", () =>
    behaviorParity({
      initial: { value: null },
      ...cards({}),
      steps: [click("button", 1), clickText("team", "span"), focus("button", 3), key("Enter"), focus("button", 0), key(" "), blur()],
      keep: ARIA_STATES
    }))

  it.live("the arrow keys move between cards and pick them, wrapping", () =>
    behaviorParity({
      initial: { value: "free" },
      ...cards({}),
      steps: [
        focus("button", 0),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowRight"),
        key("ArrowRight"),
        key("ArrowUp"),
        key("ArrowLeft"),
        key("ArrowLeft"),
        key("Home"),
        key("Tab")
      ],
      keep: ARIA_STATES
    }))

  it.live("a disabled card ignores presses but the arrows still land on it", () =>
    behaviorParity({
      initial: { value: "free" },
      ...cards({}, (v) => v === "pro" ? { disabled: true } : {}),
      steps: [click("button", 1), focus("button", 0), key("ArrowDown"), key("ArrowDown")],
      keep: ARIA_STATES
    }))

  // Mantine's card reads only its own `disabled`; the group's goes to `Radio` alone.
  it.live("cards in a disabled group stay pressable, as Mantine's", () =>
    behaviorParity({
      initial: { value: "free" },
      ...cards({ disabled: true }),
      steps: [click("button", 2), focus("button", 2), key("ArrowDown")],
      keep: ARIA_STATES
    }))

  it.live("cards in a readOnly group keep the value", () =>
    behaviorParity({
      initial: { value: "free" },
      ...cards({ readOnly: true }),
      steps: [click("button", 2), focus("button", 0), key("ArrowDown")],
      keep: ARIA_STATES
    }))

  it.live("standalone cards with a shared name move with the arrows", () =>
    behaviorParity({
      initial: { value: "a" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          ...["a", "b", "c"].map((v) =>
            m(MRadio.Card, { key: v, name: "solo", checked: s.value === v, onClick: () => set("value")(v) }, m(MRadio.Indicator, { checked: s.value === v }), v)
          )
        ),
      port: (M, h, s, set) =>
        h.div.children(
          ...["a", "b", "c"].map((v) =>
            M.RadioCard(h, { name: "solo", checked: s.value === v, onChange: () => set("value")(v) }).children(
              M.RadioIndicator(h, { checked: s.value === v }),
              v
            )
          )
        ),
      steps: [focus("button", 0), key("ArrowDown"), key("ArrowUp"), key("ArrowUp"), click("button", 1)],
      keep: ARIA_STATES
    }))

  // Mantine reads the direction from DirectionProvider; the port from the card's `dir` option.
  it.live("right-to-left: Left and Right swap", () =>
    behaviorParity({
      initial: { value: "free" },
      mantine: (s, set) =>
        m(
          DirectionProvider,
          { initialDirection: "rtl" },
          m(MRadio.Group, { label: "Plan", value: s.value, onChange: set("value") }, ...plans.map((v) => m(MRadio.Card, { key: v, value: v }, v)))
        ),
      port: (M, h, s, set) =>
        M.RadioGroup(h, {
          label: "Plan",
          value: s.value as string,
          onChange: set("value"),
          children: (g) => plans.map((v) => M.RadioCard(h, { ...g.item(v), dir: "rtl" }).children(v))
        }),
      steps: [focus("button", 0), key("ArrowLeft"), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight"), key("ArrowRight")],
      keep: ARIA_STATES
    }))

  it.live("standalone cards without a name ignore the arrows", () =>
    behaviorParity({
      initial: { value: "a" },
      mantine: (s, set) =>
        m("div", null, ...["a", "b"].map((v) => m(MRadio.Card, { key: v, checked: s.value === v, onClick: () => set("value")(v) }, v))),
      port: (M, h, s, set) =>
        h.div.children(...["a", "b"].map((v) => M.RadioCard(h, { checked: s.value === v, onChange: () => set("value")(v) }).children(v))),
      steps: [focus("button", 0), key("ArrowDown"), key(" ")],
      keep: ARIA_STATES
    }))
})
