import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider, type SliderOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

// The Slider with the controls' options, owning its value as the other demos do.
const SliderConfiguratorDemo = Html.component({
  name: "SliderConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 40 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Slider(h, {
      marks: [{ value: 20, label: "20%" }, { value: 50, label: "50%" }, { value: 80, label: "80%" }],
      ...(h.props.input as Partial<SliderOptions<typeof Msg.Type>>),
      value: model.value,
      onChange: (value) => Msg.MovedSlider({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SliderConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { Slider } from "mantine-effect"

const view = (h, model) =>
  Slider(h, {
    value: model.value,
    onChange: (value) => Msg.MovedSlider({ value }),
    marks: [
      { value: 20, label: "20%" },
      { value: 50, label: "50%" },
      { value: 80, label: "80%" }
    ]{{, props}}
  })
`,
  controls: [
    { prop: "color", type: "color", initialValue: "blue", libraryValue: "__none__" },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" },
    { prop: "showLabelOnHover", type: "boolean", initialValue: true, libraryValue: true },
    { prop: "labelAlwaysOn", type: "boolean", initialValue: false, libraryValue: false }
  ]
}

export const meta = { centered: true, maxWidth: 400 }
