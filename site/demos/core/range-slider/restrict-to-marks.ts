import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderRestrictToMarksDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [5, 15] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, model) =>
    RangeSlider(h, {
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
})

export const meta = { centered: true, maxWidth: 400 }
