import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, ColorPicker, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ PickedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorPickerUsageDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "rgba(47, 119, 150, 0.7)" }),
  update: { PickedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h).children(
      ColorPicker(h, { format: "rgba", value: model.value, onChange: (value) => Msg.PickedColor({ value }) }),
      Text(h, { mt: "md" }).children(model.value)
    )
})

export const meta = { centered: true }
