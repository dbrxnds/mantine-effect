import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderPushOnOverlapDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [25, 65] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, model) =>
    RangeSlider(h, {
      pushOnOverlap: false,
      minRange: 20,
      value: model.range,
      onChange: (range) => Msg.MovedRange({ range })
    })
})
