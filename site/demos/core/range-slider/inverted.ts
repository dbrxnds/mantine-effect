import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderInvertedDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [20, 60] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, model) =>
    RangeSlider(h, { inverted: true, value: model.range, onChange: (range) => Msg.MovedRange({ range }) })
})

export const meta = { centered: true, maxWidth: 400 }
