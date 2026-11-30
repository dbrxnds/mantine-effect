import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "SliderInvertedDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 80 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Slider(h, { inverted: true, value: model.value, onChange: (value) => Msg.MovedSlider({ value }) })
})

export const meta = { centered: true, maxWidth: 400 }
