import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Slider, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "SliderHiddenMarksDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 50 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Box(h, { pb: "md" }).children(
      Text(h, { size: "sm", mb: "xs" }).children(
        `Hidden marks allow you to snap to specific values without displaying them visually. Current value: ${model.value}`
      ),
      Slider(h, {
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        min: 0,
        max: 100,
        step: 1,
        restrictToMarks: true,
        marks: [
          { value: 0, label: "0%" },
          { value: 25, hidden: true },
          { value: 50, label: "50%" },
          { value: 75, hidden: true },
          { value: 100, label: "100%" }
        ]
      })
    )
})
