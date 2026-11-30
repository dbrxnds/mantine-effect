import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({
  MovedFirst: { range: Range },
  MovedSecond: { range: Range }
})

export const Demo = Html.component({
  name: "RangeSliderMarksDemo",
  model: Schema.Struct({ first: Range, second: Range }),
  message: Msg
}).make({
  init: () => ({ first: [20, 60] as const, second: [20, 60] as const }),
  update: {
    MovedFirst: ($, { range }) => $.evolve({ first: range }),
    MovedSecond: ($, { range }) => $.evolve({ second: range })
  },
  view: (h, model) =>
    Box(h).children(
      RangeSlider(h, {
        key: "first",
        value: model.first,
        onChange: (range) => Msg.MovedFirst({ range }),
        marks: [{ value: 10 }, { value: 40 }, { value: 95 }],
        mb: 32
      }),
      RangeSlider(h, {
        key: "second",
        mb: 32,
        value: model.second,
        onChange: (range) => Msg.MovedSecond({ range }),
        marks: [{ value: 20, label: "20%" }, { value: 50, label: "50%" }, { value: 80, label: "80%" }]
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
