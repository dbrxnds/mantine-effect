import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker, DEFAULT_THEME } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

// The ColorPicker in the control's size, owning its value as the other demos do.
const ColorPickerSizeDemo = Html.component({
  name: "ColorPickerSizeDemo",
  props: Schema.Struct({ size: Schema.String }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "rgba(50, 151, 194, 1)" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorPicker(h, {
      mx: "auto",
      format: "rgba",
      value: model.value,
      onChange: (value) => Msg.PickedColor({ value }),
      swatches: Object.keys(DEFAULT_THEME.colors).map((color) => DEFAULT_THEME.colors[color]![6]),
      size: h.props.size
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ColorPickerSizeDemo(h, { props: { size: props.size } }),
  code: `
import { ColorPicker, DEFAULT_THEME } from "mantine-effect"

const view = (h, model) =>
  ColorPicker(h, {
    mx: "auto",
    format: "rgba",
    value: model.value,
    onChange: (value) => Msg.PickedColor({ value }),
    swatches: Object.keys(DEFAULT_THEME.colors).map((color) => DEFAULT_THEME.colors[color][6]){{, props}}
  })
`,
  controls: [{ prop: "size", type: "size", initialValue: "sm", libraryValue: "sm" }]
}
