import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Slider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "SliderDomainDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 25 }),
  update: { MovedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    Slider(h, {
      domain: [0, 100],
      min: 10,
      max: 90,
      value: model.value,
      onChange: (value) => Msg.MovedSlider({ value }),
      mb: 40,
      marks: [{ value: 10, label: "min" }, { value: 90, label: "max" }]
    })
})

export const meta = { maxWidth: 400, centered: true }
