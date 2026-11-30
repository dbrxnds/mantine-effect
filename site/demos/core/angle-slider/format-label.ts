import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AngleSlider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ TurnedSlider: { value: Schema.Number } })

export const Demo = Html.component({
  name: "AngleSliderFormatLabelDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0 }),
  update: { TurnedSlider: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    AngleSlider(h, {
      "aria-label": "Angle slider",
      formatLabel: (value) => `${value}°`,
      value: model.value,
      onChange: (value) => Msg.TurnedSlider({ value })
    })
})

export const meta = { centered: true }
