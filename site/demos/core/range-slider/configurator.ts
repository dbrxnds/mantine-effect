import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider, type RangeSliderOptions } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Schema.Tuple([Schema.Number, Schema.Number]) } })

// The RangeSlider with the controls' options, owning its value as the other demos do.
const RangeSliderConfiguratorDemo = Html.component({
  name: "RangeSliderConfiguratorDemo",
  props: Schema.Struct({ input: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Boolean])) }),
  model: Schema.Struct({ range: Schema.Tuple([Schema.Number, Schema.Number]) }),
  message: Msg
}).make({
  init: () => ({ range: [20, 60] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, model) =>
    RangeSlider(h, {
      marks: [{ value: 20, label: "20%" }, { value: 50, label: "50%" }, { value: 80, label: "80%" }],
      ...(h.props.input as Partial<RangeSliderOptions<typeof Msg.Type>>),
      value: model.range,
      onChange: (range) => Msg.MovedRange({ range })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => RangeSliderConfiguratorDemo(h, { props: { input: props } }),
  code: `
import { RangeSlider } from "mantine-effect"

const view = (h, model) =>
  RangeSlider(h, {
    value: model.range,
    onChange: (range) => Msg.MovedRange({ range }),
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
