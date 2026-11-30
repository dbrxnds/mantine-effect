import { SegmentedControl as MSegmentedControl } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing"
import { Locator } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { SegmentedControl } from "../src/components/SegmentedControl.ts"
import { expectParity, m } from "./parity.ts"

const noop = () => {}
const data = ["React", "Vue", { label: "Svelte", value: "svelte", disabled: true }]

describe("SegmentedControl parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["value", { value: "Vue" }],
    ["color size radius", { value: "Vue", color: "grape", size: "lg", radius: "xl" }],
    ["css color autoContrast", { value: "React", color: "yellow.2", autoContrast: true }],
    ["disabled", { value: "React", disabled: true }],
    ["readOnly", { value: "Vue", readOnly: true }],
    ["fullWidth vertical", { value: "React", fullWidth: true, orientation: "vertical" }],
    ["no item borders, transition", { withItemsBorders: false, transitionDuration: 300, transitionTimingFunction: "linear" }],
    ["style props", { mt: "md", className: "extra", classNames: { label: "lbl" }, size: 20 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => SegmentedControl(h, { data, name: "fw", ...props } as any),
        m(MSegmentedControl, { data, name: "fw", onChange: noop, ...props })
      ))
  }
  it.effect("node labels", () =>
    expectParity(
      (h) => SegmentedControl(h, { name: "fw", data: [{ value: "a", label: h.b("A") }, { value: "b", label: "B" }] }),
      m(MSegmentedControl, { name: "fw", data: [{ value: "a", label: m("b", null, "A") }, { value: "b", label: "B" }] })
    ))
})

describe("SegmentedControl behaviour", () => {
  const PickerMessage = UiSchema.TaggedEnum({ PickedFramework: { framework: Schema.String } })
  const Picker = Html.component({
    name: "Picker",
    model: Schema.Struct({ framework: Schema.String }),
    message: PickerMessage
  }).make({
    init: () => ({ framework: "React" }),
    update: (_, { framework }) => ({ framework }),
    view: (h, model) =>
      h.div.children(
        SegmentedControl(h, {
          data,
          value: model.framework,
          onChange: (framework) => PickerMessage.PickedFramework({ framework })
        }),
        h.output.children(model.framework)
      )
  })

  it.effect("clicking a segment sends its value", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Picker, {})
      s.expect(HtmlLocator.role("radio", { name: "React" })).toBeChecked()
        .click("Vue")
        .expect(Locator.tag("output")).toHaveText("Vue")
        .expect(HtmlLocator.role("radio", { name: "Vue" })).toBeChecked()
        .expect(HtmlLocator.role("radio", { name: "React" })).toBeChecked(false)
    }))
})
