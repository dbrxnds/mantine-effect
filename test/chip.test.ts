import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { Chip as MChip } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Chip, ChipGroup } from "../src/components/Chip.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}

// Mantine leaks `color` and `radius` onto the chip's <input> as DOM attributes;
// the port only writes them as CSS variables.
const leaks = { mantineQuirks: ["color", "radius"] }

describe("Chip parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["checked", { checked: true, onChange: noop }],
    ["outline red", { variant: "outline", color: "red", checked: true, onChange: noop }],
    ["light lg radius", { variant: "light", size: "lg", radius: "xs" }],
    ["filled css color", { variant: "filled", color: "#1c7ed6" }],
    ["autoContrast", { color: "yellow.2", autoContrast: true, checked: true, onChange: noop }],
    ["disabled", { disabled: true }],
    ["no icon", { checked: true, icon: null, onChange: noop }],
    ["radio", { type: "radio", name: "size", value: "s" }],
    ["style props", { mt: 4, className: "x" }],
    ["readOnly", { readOnly: true, checked: true, onChange: noop }],
    ["wrapperProps", { wrapperProps: { title: "w" } }],
    ["number size", { size: 26 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Chip(h, { id: "c", ...props } as any).children("Label"),
        m(MChip, { id: "c", ...props }, "Label"),
        leaks
      ))
  }
  it.effect("custom icon", () =>
    expectParity(
      (h) => Chip(h, { id: "c", checked: true, icon: h.b("!") }).children("Label"),
      m(MChip, { id: "c", checked: true, icon: m("b", null, "!"), onChange: noop }, "Label")
    ))
})

describe("ChipGroup parity", () => {
  it.effect("single", () =>
    expectParity(
      (h) =>
        ChipGroup(h, {
          value: "l",
          children: (group) => [
            Chip(h, { id: "s", ...group.item("s") }).children("Small"),
            Chip(h, { id: "l", ...group.item("l") }).children("Large")
          ]
        }),
      m(
        MChip.Group,
        { value: "l", onChange: noop },
        m(MChip, { id: "s", value: "s" }, "Small"),
        m(MChip, { id: "l", value: "l" }, "Large")
      )
    ))
  it.effect("multiple", () =>
    expectParity(
      (h) =>
        ChipGroup(h, {
          multiple: true,
          value: ["s"],
          children: (group) => [
            Chip(h, { id: "s", ...group.item("s") }).children("Small"),
            Chip(h, { id: "l", ...group.item("l") }).children("Large")
          ]
        }),
      m(
        MChip.Group,
        { multiple: true, value: ["s"], onChange: noop },
        m(MChip, { id: "s", value: "s" }, "Small"),
        m(MChip, { id: "l", value: "l" }, "Large")
      )
    ))
})

describe("Chip behaviour", () => {
  const ChipMessage = UiSchema.TaggedEnum({
    ToggledAwesome: { awesome: Schema.Boolean },
    PickedSize: { size: Schema.String }
  })
  const Filters = Html.component({
    name: "Filters",
    model: Schema.Struct({ awesome: Schema.Boolean, size: Schema.String }),
    message: ChipMessage
  }).make({
    init: () => ({ awesome: false, size: "s" }),
    update: ($, message) =>
      message._tag === "ToggledAwesome"
        ? { ...$.model, awesome: message.awesome }
        : { ...$.model, size: message.size },
    view: (h, model) =>
      h.div.children(
        Chip(h, { checked: model.awesome, onChange: (awesome) => ChipMessage.ToggledAwesome({ awesome }) })
          .children("Awesome"),
        Chip(h, { value: "fixed", checked: true, readOnly: true, onChange: (awesome) => ChipMessage.ToggledAwesome({ awesome }) })
          .children("Fixed"),
        ChipGroup(h, {
          value: model.size,
          onChange: (size) => ChipMessage.PickedSize({ size }),
          children: (group) => [
            Chip(h, group.item("s")).children("Small"),
            Chip(h, group.item("l")).children("Large")
          ]
        }),
        h.output.children(`${model.awesome}|${model.size}`)
      )
  })

  it.effect("clicking a chip sends its new state, and a group its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Filters, {})
      s.click(HtmlLocator.role("checkbox", { name: "Awesome" }))
        .expect(Locator.tag("output")).toHaveText("true|s")
        .click(HtmlLocator.role("radio", { name: "Large" }))
        .expect(Locator.tag("output")).toHaveText("true|l")
        .expect(HtmlLocator.role("radio", { name: "Large" })).toBeChecked()
    }))

  it.effect("a read-only chip cancels the click", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Filters, {})
      s.click(HtmlLocator.role("checkbox", { name: "Fixed" }))
        .expectDefaultPrevented()
        .expectIgnored()
        .expect(Locator.tag("output")).toHaveText("false|s")
    }))
})
