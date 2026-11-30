import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker, DEFAULT_THEME } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

// The ColorPicker with the control's swatches per row, owning its value as the other demos do.
const ColorPickerSwatchesPerRowDemo = Html.component({
  name: "ColorPickerSwatchesPerRowDemo",
  props: Schema.Struct({ swatchesPerRow: Schema.Number }),
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "rgba(50, 151, 194, 1)" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorPicker(h, {
      mx: "auto",
      format: "hex",
      value: model.value,
      onChange: (value) => Msg.PickedColor({ value }),
      swatches: Object.keys(DEFAULT_THEME.colors).map((color) => DEFAULT_THEME.colors[color]![6]),
      swatchesPerRow: h.props.swatchesPerRow
    })
})

export const configurator: ConfiguratorDemo = {
  render: (h, props) => ColorPickerSwatchesPerRowDemo(h, { props: { swatchesPerRow: props.swatchesPerRow } }),
  code: `
import { ColorPicker, DEFAULT_THEME } from "mantine-effect"

const view = (h, model) =>
  ColorPicker(h, {
    mx: "auto",
    format: "hex",
    value: model.value,
    onChange: (value) => Msg.PickedColor({ value }),
    swatches: Object.keys(DEFAULT_THEME.colors).map((color) => DEFAULT_THEME.colors[color][6]){{, props}}
  })
`,
  controls: [{ prop: "swatchesPerRow", type: "number", initialValue: 7, libraryValue: 7, min: 5, max: 12 }]
}
