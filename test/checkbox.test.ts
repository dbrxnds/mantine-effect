import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { Checkbox as MCheckbox, CheckIcon as MCheckIcon } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import {
  Checkbox,
  CheckboxCard,
  CheckboxGroup,
  CheckboxIndicator,
  CheckIcon
} from "../src/components/Checkbox.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

describe("Checkbox parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["checked label", { checked: true, label: "Accept", onChange: noop }],
    ["description error", { label: "Accept", description: "Terms", error: "Required" }],
    ["boolean error", { label: "Accept", error: true }],
    ["disabled", { label: "Accept", disabled: true }],
    ["size radius color", { label: "Accept", size: "lg", radius: "xl", color: "red" }],
    ["outline", { variant: "outline", color: "grape", checked: true, onChange: noop }],
    ["outline shade", { variant: "outline", color: "grape.3" }],
    ["css color, icon color", { color: "#ff00aa", iconColor: "dark" }],
    ["autoContrast", { color: "yellow.2", autoContrast: true }],
    ["label left", { label: "Accept", labelPosition: "left" }],
    ["name value", { name: "terms", value: "yes" }],
    ["style props", { mt: "md", className: "extra", style: { color: "red" }, label: "Accept" }],
    ["classNames", { label: "L", description: "D", classNames: { root: "r", input: "i", label: "l", body: "b", description: "d" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Checkbox(h, { id: "c", ...props } as any), m(MCheckbox, { id: "c", ...props })))
  }
  // Mantine writes data-indeterminate in a client effect, so its server HTML lacks it;
  // the port writes it at render. Compared against Mantine given the attribute.
  it.effect("indeterminate", () =>
    expectParity(
      (h) => Checkbox(h, { id: "c", indeterminate: true, label: "Some" }),
      m(MCheckbox, { id: "c", indeterminate: true, label: "Some", "data-indeterminate": "true" })
    ))
  it.effect("custom icon", () =>
    expectParity(
      (h) => Checkbox(h, { id: "c", icon: ({ className }) => h.i.class(className).children("*") }),
      m(MCheckbox, { id: "c", icon: ({ className }: any) => m("i", { className }, "*") })
    ))
  it.effect("CheckIcon", () => expectParity((h) => CheckIcon(h, { size: 12 }), m(MCheckIcon, { size: 12 })))
})

describe("CheckboxGroup parity", () => {
  it.effect("group", () =>
    expectParity(
      (h) =>
        CheckboxGroup(h, {
          id: "g",
          label: "Pick",
          description: "Any",
          error: "Pick one",
          value: ["a"],
          children: (group) => [
            Checkbox(h, { id: "a", label: "A", ...group.item("a") }),
            Checkbox(h, { id: "b", label: "B", ...group.item("b") })
          ]
        }),
      m(
        MCheckbox.Group,
        { id: "g", label: "Pick", description: "Any", error: "Pick one", value: ["a"], onChange: noop },
        m(MCheckbox, { id: "a", label: "A", value: "a" }),
        m(MCheckbox, { id: "b", label: "B", value: "b" })
      )
    ))
  it.effect("disabled sized group", () =>
    expectParity(
      (h) =>
        CheckboxGroup(h, {
          id: "g",
          size: "lg",
          disabled: true,
          value: [],
          children: (group) => Checkbox(h, { id: "a", label: "A", ...group.item("a") })
        }),
      m(MCheckbox.Group, { id: "g", size: "lg", disabled: true, value: [], onChange: noop }, m(MCheckbox, { id: "a", label: "A", value: "a" }))
    ))
})

describe("CheckboxIndicator and CheckboxCard parity", () => {
  it.effect("indicator", () =>
    expectParity((h) => CheckboxIndicator(h, {}), m(MCheckbox.Indicator, {})))
  it.effect("indicator checked outline", () =>
    expectParity(
      (h) => CheckboxIndicator(h, { checked: true, variant: "outline", color: "red", size: "md", radius: "sm" }),
      m(MCheckbox.Indicator, { checked: true, variant: "outline", color: "red", size: "md", radius: "sm" })
    ))
  it.effect("indicator indeterminate disabled", () =>
    expectParity(
      (h) => CheckboxIndicator(h, { indeterminate: true, disabled: true }),
      m(MCheckbox.Indicator, { indeterminate: true, disabled: true })
    ))
  // Mantine also leaks `radius` onto the <button> as a DOM attribute; the port only writes --card-radius.
  it.effect("card", () =>
    expectParity(
      (h) => CheckboxCard(h, { checked: true }).children(CheckboxIndicator(h, { checked: true })),
      m(MCheckbox.Card, { checked: true, onChange: noop }, m(MCheckbox.Indicator, null))
    ))
  it.effect("card without border", () =>
    expectParity(
      (h) => CheckboxCard(h, { withBorder: false, className: "x" }).children("Plan"),
      m(MCheckbox.Card, { withBorder: false, className: "x" }, "Plan")
    ))
})

describe("Checkbox behaviour", () => {
  const CheckboxMessage = UiSchema.TaggedEnum({
    ToggledNotify: { checked: Schema.Boolean },
    PickedFrameworks: { value: Schema.Array(Schema.String) }
  })
  const Settings = Html.component({
    name: "Settings",
    model: Schema.Struct({ notify: Schema.Boolean, picked: Schema.Array(Schema.String) }),
    message: CheckboxMessage
  }).make({
    init: () => ({ notify: false, picked: [] }),
    update: ($, message) =>
      message._tag === "ToggledNotify"
        ? { ...$.model, notify: message.checked }
        : { ...$.model, picked: message.value },
    view: (h, model) =>
      h.div.children(
        Checkbox(h, {
          label: "Notify me",
          checked: model.notify,
          onChange: (checked) => CheckboxMessage.ToggledNotify({ checked })
        }),
        CheckboxGroup(h, {
          label: "Frameworks",
          value: model.picked,
          onChange: (value) => CheckboxMessage.PickedFrameworks({ value }),
          children: (group) => [
            Checkbox(h, { label: "Effect", ...group.item("effect") }),
            CheckboxCard(h, group.item("react")).children("React card")
          ]
        }),
        h.output.children(`${model.notify}|${model.picked.join(",")}`)
      )
  })
  const notify = HtmlLocator.role("checkbox", { name: "Notify me" })
  const effect = HtmlLocator.role("checkbox", { name: "Effect" })

  it.effect("clicking sends the new checked state", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, {})
      s.click(notify)
        .expect(notify).toBeChecked()
        .expect(Locator.tag("output")).toHaveText("true|")
        .click(notify)
        .expect(notify).toBeChecked(false)
        .expect(Locator.tag("output")).toHaveText("false|")
    }))

  it.effect("a group sends the new list of values", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Settings, {})
      s.click(effect)
        .expect(Locator.tag("output")).toHaveText("false|effect")
        .click("React card")
        .expect(Locator.tag("output")).toHaveText("false|effect,react")
        .click(effect)
        .expect(Locator.tag("output")).toHaveText("false|react")
    }))
})
