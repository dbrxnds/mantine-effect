import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

// The Slider with the control's thumb size, owning its value as the other demos do.
const SliderThumbSizeDemo = Html.component({
  name: "SliderThumbSizeDemo",
  props: Schema.Struct({ thumbSize: Schema.Number }),
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 20 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Slider(h, {
      thumbSize: h.props.thumbSize,
      value: model.value,
      onChange: (value) => Msg.MovedSlider({ value })
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SliderThumbSizeDemo(h, { props: { thumbSize: props.thumbSize } }),
  code: `
import { Slider } from "mantine-effect"

const view = (h, model) =>
  Slider(h, {
    value: model.value,
    onChange: (value) => Msg.MovedSlider({ value }){{, props}}
  })
`,
  controls: [{ prop: "thumbSize", type: "number", min: 16, max: 32, initialValue: 14, libraryValue: null }]
}

export const meta = { maxWidth: 400, centered: true }
