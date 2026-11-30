import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AlphaSlider, Box, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedAlpha: { value: Schema.Number } })

export const Demo = Html.component({
  name: "AlphaSliderUsageDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0.55 }),
  update: { MovedAlpha: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h).children(
      Text(h).children(`Alpha value: ${model.value}`),
      AlphaSlider(h, { color: "#1c7ed6", value: model.value, onChange: (value) => Msg.MovedAlpha({ value }) })
    )
})

export const meta = { centered: true, maxWidth: 300 }
