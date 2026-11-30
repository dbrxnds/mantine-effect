import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "SliderStartPointDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 40 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Slider(h, {
      startPointValue: -50,
      min: -100,
      max: 100,
      value: model.value,
      onChange: (value) => Msg.MovedSlider({ value }),
      mb: 40,
      marks: [
        { value: -100, label: "-100" },
        { value: -50, label: "-50" },
        { value: 0, label: "0" },
        { value: 50, label: "50" },
        { value: 100, label: "100" }
      ]
    })
})

export const meta = { centered: true, maxWidth: 400 }
