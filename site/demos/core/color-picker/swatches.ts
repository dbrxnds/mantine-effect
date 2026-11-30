import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker, DEFAULT_THEME, Stack } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorPickerSwatchesDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "rgba(50, 151, 194, 1)" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Stack(h, { align: "center" }).children(
      ColorPicker(h, {
        format: "hex",
        value: model.value,
        onChange: (value) => Msg.PickedColor({ value }),
        swatches: Object.keys(DEFAULT_THEME.colors).map((color) => DEFAULT_THEME.colors[color]![6])
      })
    )
})
