import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorPickerFullWidthDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorPicker(h, {
      fullWidth: true,
      size: "lg",
      format: "rgba",
      value: model.value,
      onChange: (value) => Msg.PickedColor({ value })
    })
})
