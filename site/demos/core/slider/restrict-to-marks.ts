import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider, Slider, Stack } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({
  MovedSlider: { value: Schema.Number },
  MovedRange: { range: Range }
})

export const Demo = Html.component({
  name: "SliderRestrictToMarksDemo",
  model: Schema.Struct({ value: Schema.Number, range: Range }),
  message: Msg
}).make({
  init: () => ({ value: 25, range: [5, 15] as const }),
  update: {
    MovedSlider: ($, { value }) => $.evolve({ value }),
    MovedRange: ($, { range }) => $.evolve({ range })
  },
  view: (h, model) =>
    Stack(h).children(
      Slider(h, {
        key: "slider",
        restrictToMarks: true,
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        marks: Array.from({ length: 5 }).map((_, index) => ({ value: index * 25 }))
      }),
      RangeSlider(h, {
        key: "range",
        restrictToMarks: true,
        value: model.range,
        onChange: (range) => Msg.MovedRange({ range }),
        marks: [
          { value: 5 },
          { value: 15 },
          { value: 25 },
          { value: 35 },
          { value: 70 },
          { value: 80 },
          { value: 90 }
        ]
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
