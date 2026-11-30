import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AngleSlider, type AngleSliderOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ TurnedSlider: { value: Schema.Number } })

// The AngleSlider with the controls' options, owning its value as the other demos do.
const AngleSliderUsageDemo = Html.component({
  name: "AngleSliderUsageDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.Number, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0 }),
  update: { TurnedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    AngleSlider(h, {
      "aria-label": "Angle slider",
      ...(h.props.input as Partial<AngleSliderOptions<typeof Msg.Type>>),
      value: model.value,
      onChange: (value) => Msg.TurnedSlider({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => AngleSliderUsageDemo(h, { props: { input: props } }),
  code: `
import { AngleSlider } from "mantine-effect"

const view = (h, model) =>
  AngleSlider(h, {
    "aria-label": "Angle slider",
    value: model.value,
    onChange: (value) => Msg.TurnedSlider({ value }){{, props}}
  })
`,
  controls: [
    { type: "number", prop: "size", initialValue: 60, libraryValue: null, min: 50, max: 200 },
    { type: "number", prop: "thumbSize", initialValue: 8, libraryValue: null, min: 1, max: 100 },
    { type: "boolean", prop: "withLabel", initialValue: true, libraryValue: true }
  ]
}

export const meta = { centered: true }
