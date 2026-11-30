import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider, Slider } from "mantine-effect"

const marks = [
  { value: 20, label: "20%" },
  { value: 50, label: "50%" },
  { value: 80, label: "80%" }
]

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({
  MovedSlider: { value: Schema.Number },
  MovedRange: { range: Range }
})

export const Demo = Html.component({
  name: "SliderVerticalDemo",
  model: Schema.Struct({ value: Schema.Number, range: Range }),
  message: Msg
}).make({
  init: () => ({ value: 45, range: [25, 65] as const }),
  update: {
    MovedSlider: ($, { value }) => $.evolve({ value }),
    MovedRange: ($, { range }) => $.evolve({ range })
  },
  view: (h, model) =>
    h.div.style({ display: "flex", gap: "40px" }).children(
      Slider(h, {
        key: "slider",
        orientation: "vertical",
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        marks
      }),
      RangeSlider(h, {
        key: "range",
        orientation: "vertical",
        value: model.range,
        onChange: (range) => Msg.MovedRange({ range }),
        marks
      })
    )
})

export const meta = { centered: true }
