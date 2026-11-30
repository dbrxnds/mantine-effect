import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, HueSlider, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedHue: { value: Schema.Number } })

export const Demo = Html.component({
  name: "HueSliderUsageDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 250 }),
  update: { MovedHue: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h).children(
      Text(h).children(`Hue value: ${model.value}`),
      HueSlider(h, { value: model.value, onChange: (value) => Msg.MovedHue({ value }) })
    )
})

export const meta = { centered: true, maxWidth: 300 }
