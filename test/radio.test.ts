import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { Radio as MRadio, RadioIcon as MRadioIcon } from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import { Window } from "happy-dom"
import { Effect, Schema } from "effect"
import {
  NavigateRadioCards,
  navigateRadioCards,
  Radio,
  RadioCard,
  RadioGroup,
  RadioIcon,
  RadioIndicator
} from "../src/components/Radio.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("Radio parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["checked label", { checked: true, label: "Free", onChange: noop }],
    ["description error", { label: "Free", description: "No card", error: "Pick one" }],
    ["boolean error", { label: "Free", error: true }],
    ["disabled", { label: "Free", disabled: true }],
    ["size radius color", { label: "Free", size: "xl", radius: "xs", color: "teal" }],
    ["outline", { variant: "outline", color: "orange", checked: true, onChange: noop }],
    ["outline shade", { variant: "outline", color: "orange.3" }],
    ["icon color autoContrast", { color: "lime.2", autoContrast: true }],
    ["iconColor", { iconColor: "red" }],
    ["label left", { label: "Free", labelPosition: "left" }],
    ["name value", { name: "plan", value: "free" }],
    ["style props", { mb: 10, className: "x", label: "Free" }],
    ["light", { variant: "light", color: "grape", checked: true, onChange: noop }],
    ["light iconColor", { variant: "light", iconColor: "red" }],
    ["without error styles", { error: "Bad", withErrorStyles: false }],
    ["readOnly", { readOnly: true, label: "Locked" }],
    ["described by", { description: "D", "aria-describedby": "more" }],
    ["number size", { size: 28 }],
    ["wrapperProps", { wrapperProps: { title: "wrap" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Radio(h, { id: "r", ...props } as any), m(MRadio, { id: "r", ...props })))
  }
  it.effect("custom icon", () =>
    expectParity(
      (h) => Radio(h, { id: "r", icon: ({ className }) => h.i.class(className).children("o") }),
      m(MRadio, { id: "r", icon: ({ className }: any) => m("i", { className }, "o") })
    ))
})

describe("RadioGroup parity", () => {
  it.effect("group", () =>
    expectParity(
      (h) =>
        RadioGroup(h, {
          id: "g",
          name: "plan",
          label: "Plan",
          description: "Pick one",
          error: "Required",
          required: true,
          value: "pro",
          children: (group) => [
            Radio(h, { id: "a", label: "Free", ...group.item("free") }),
            Radio(h, { id: "b", label: "Pro", ...group.item("pro") })
          ]
        }),
      m(
        MRadio.Group,
        { id: "g", name: "plan", label: "Plan", description: "Pick one", error: "Required", required: true, value: "pro", onChange: noop },
        m(MRadio, { id: "a", label: "Free", value: "free" }),
        m(MRadio, { id: "b", label: "Pro", value: "pro" })
      )
    ))
  it.effect("sized disabled group", () =>
    expectParity(
      (h) =>
        RadioGroup(h, {
          id: "g",
          name: "plan",
          size: "lg",
          disabled: true,
          value: null,
          children: (group) => Radio(h, { id: "a", label: "Free", ...group.item("free") })
        }),
      m(MRadio.Group, { id: "g", name: "plan", size: "lg", disabled: true, value: null, onChange: noop }, m(MRadio, { id: "a", label: "Free", value: "free" }))
    ))
})

describe("RadioIndicator and RadioCard parity", () => {
  it.effect("RadioIcon", () => expectParity((h) => RadioIcon(h, { size: 10 }), m(MRadioIcon, { size: 10 })))
  it.effect("indicator number size, light", () =>
    expectParity(
      (h) => RadioIndicator(h, { size: 30, variant: "light", color: "cyan", checked: true }),
      m(MRadio.Indicator, { size: 30, variant: "light", color: "cyan", checked: true })
    ))
  it.effect("card in a group takes its name", () =>
    expectParity(
      (h) =>
        RadioGroup(h, {
          id: "g",
          name: "tier",
          value: "b",
          children: (group) => [
            RadioCard(h, { radius: "lg", ...group.item("a") }).children("A"),
            RadioCard(h, group.item("b")).children("B")
          ]
        }),
      m(
        MRadio.Group,
        { id: "g", name: "tier", value: "b", onChange: noop },
        m(MRadio.Card, { value: "a", radius: "lg" }, "A"),
        m(MRadio.Card, { value: "b" }, "B")
      ),
      // Mantine leaks `radius` onto the card's <button>.
      { mantineQuirks: ["radius"] }
    ))
  it.effect("indicator", () => expectParity((h) => RadioIndicator(h, {}), m(MRadio.Indicator, {})))
  it.effect("indicator checked outline", () =>
    expectParity(
      (h) => RadioIndicator(h, { checked: true, variant: "outline", color: "red", size: "lg", disabled: true }),
      m(MRadio.Indicator, { checked: true, variant: "outline", color: "red", size: "lg", disabled: true })
    ))
  it.effect("card", () =>
    expectParity(
      (h) => RadioCard(h, { checked: true, name: "plan", value: "pro" }).children(RadioIndicator(h, { checked: true })),
      m(MRadio.Card, { checked: true, name: "plan", value: "pro" }, m(MRadio.Indicator, null))
    ))
  // Outside a group with neither `checked` nor `value`, Mantine compares
  // `undefined === undefined` and renders the card checked; the port doesn't copy that.
  it.effect("card without border", () =>
    expectParity(
      (h) => RadioCard(h, { withBorder: false, checked: false }).children("Pro"),
      m(MRadio.Card, { withBorder: false, checked: false }, "Pro")
    ))
})

describe("RadioGroup behaviour", () => {
  const RadioMessage = UiSchema.TaggedEnum({ PickedPlan: { plan: Schema.String } })
  const PlanForm = Html.component({
    name: "PlanForm",
    model: Schema.Struct({ plan: Schema.String }),
    message: RadioMessage
  }).make({
    init: () => ({ plan: "free" }),
    update: (_, { plan }) => ({ plan }),
    view: (h, model) =>
      h.div.children(
        RadioGroup(h, {
          label: "Plan",
          name: "plan",
          value: model.plan,
          onChange: (plan) => RadioMessage.PickedPlan({ plan }),
          children: (group) => [
            Radio(h, { label: "Free", ...group.item("free") }),
            Radio(h, { label: "Pro", ...group.item("pro") }),
            RadioCard(h, group.item("team")).children("Team card")
          ]
        }),
        h.output.children(model.plan)
      )
  })
  const free = HtmlLocator.role("radio", { name: "Free" })
  const pro = HtmlLocator.role("radio", { name: "Pro" })

  it.effect("clicking an option sends its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(PlanForm, {})
      s.expectMount(NavigateRadioCards({ name: "plan" }))
        .expect(free).toBeChecked()
        .click(pro)
        .expect(pro).toBeChecked()
        .expect(free).toBeChecked(false)
        .expect(Locator.tag("output")).toHaveText("pro")
        .click("Team card")
        .expect(Locator.tag("output")).toHaveText("team")
        .expect(pro).toBeChecked(false)
    }))
})

describe("RadioCard arrow keys", () => {
  // Mantine's keydown, run on a DOM of three cards: it focuses and clicks the next or previous card.
  const setup = () => {
    const window = new Window()
    const document = window.document
    document.body.innerHTML = ["a", "b", "c"].map((v) => `<button role="radio" name="tier" id="${v}"></button>`).join("") +
      `<button role="radio" name="other" id="z"></button>`
    const clicked: Array<string> = []
    const cards = Array.from(document.querySelectorAll("button")) as unknown as Array<HTMLElement>
    for (const card of cards) card.addEventListener("click", () => clicked.push(card.id))
    const press = (from: string, code: string, dir: "ltr" | "rtl" = "ltr") => {
      const card = document.getElementById(from) as unknown as HTMLElement
      let prevented = false
      const handled = navigateRadioCards(card, { code, target: card, preventDefault: () => (prevented = true) }, "tier", dir)
      return { handled, prevented, focused: (document.activeElement as unknown as HTMLElement | null)?.id }
    }
    return { clicked, press }
  }

  it("Down and Right go to the next card, wrapping; Up and Left to the previous", () => {
    const { clicked, press } = setup()
    assert.deepStrictEqual(press("a", "ArrowDown"), { handled: true, prevented: true, focused: "b" })
    assert.deepStrictEqual(press("c", "ArrowRight").focused, "a")
    assert.deepStrictEqual(press("a", "ArrowUp").focused, "c")
    assert.deepStrictEqual(press("b", "ArrowLeft").focused, "a")
    assert.deepStrictEqual(clicked, ["b", "a", "c", "a"])
  })

  it("right-to-left swaps Left and Right; other keys are left alone", () => {
    const { clicked, press } = setup()
    assert.strictEqual(press("a", "ArrowLeft", "rtl").focused, "b")
    assert.strictEqual(press("b", "ArrowRight", "rtl").focused, "a")
    assert.deepStrictEqual(press("a", "KeyA"), { handled: false, prevented: false, focused: "a" })
    assert.deepStrictEqual(clicked, ["b", "a"])
  })
})
