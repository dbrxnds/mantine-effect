import { NativeSelect as MNativeSelect } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { NativeSelect } from "../src/components/NativeSelect.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}
const data = ["React", { value: "vue", label: "Vue" }, { value: "ng", label: "Angular", disabled: true }]

describe("NativeSelect parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { data }],
    ["value", { data, value: "vue", onChange: noop }],
    ["label description error required", { data, label: "Framework", description: "Pick one", error: "Required", required: true }],
    ["boolean error", { data, error: true }],
    ["disabled size", { data, disabled: true, size: "lg", radius: "md" }],
    ["filled", { data, variant: "filled", label: "Framework" }],
    ["right section", { data, rightSection: "R", leftSection: "L" }],
    ["groups", { data: [{ group: "Front", items: ["React", "Vue"] }, { group: "Back", items: [{ value: "go", label: "Go" }] }] }],
    ["style props", { data, mt: "sm", className: "outer", name: "fw" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => NativeSelect(h, { id: "s", ...props } as any), m(MNativeSelect, { id: "s", ...props })))
  }
  it.effect("children", () =>
    expectParity(
      (h) => NativeSelect(h, { id: "s" }).children(h.option.attr("value", "a").children("A")),
      m(MNativeSelect, { id: "s" }, m("option", { value: "a" }, "A"))
    ))
})

describe("NativeSelect behaviour", () => {
  const PickerMessage = UiSchema.TaggedEnum({ PickedFramework: { value: Schema.String } })
  const Picker = Html.component({
    name: "Picker",
    model: Schema.Struct({ framework: Schema.String }),
    message: PickerMessage
  }).make({
    init: () => ({ framework: "React" }),
    update: (_, { value }) => ({ framework: value }),
    view: (h, model) =>
      h.div.children(
        NativeSelect(h, {
          label: "Framework",
          data,
          value: model.framework,
          onChange: (value) => PickerMessage.PickedFramework({ value })
        }),
        h.output.children(model.framework)
      )
  })
  const select = HtmlLocator.label("Framework")

  it.effect("choosing an option sends its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Picker, {})
      s.expect(select).toHaveValue("React")
        .change(select, "vue")
        .expect(Locator.tag("output")).toHaveText("vue")
        .expect(select).toHaveValue("vue")
    }))
})
