import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Text } from "mantine-effect"

const marks = [{ value: 0 }, { value: 25 }, { value: 50 }, { value: 75 }, { value: 100 }]

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({
  MovedDecimal: { range: Range },
  MovedMarked: { range: Range }
})

export const Demo = Html.component({
  name: "RangeSliderStepDemo",
  model: Schema.Struct({ decimal: Range, marked: Range }),
  message: Msg
}).make({
  init: () => ({ decimal: [0, 10] as const, marked: [50, 75] as const }),
  update: {
    MovedDecimal: ($, { range }) => $.evolve({ decimal: range }),
    MovedMarked: ($, { range }) => $.evolve({ marked: range })
  },
  view: (h, model) =>
    Box(h).children(
      Text(h).children("Decimal step"),
      RangeSlider(h, {
        key: "decimal",
        minRange: 2,
        value: model.decimal,
        onChange: (range) => Msg.MovedDecimal({ range }),
        min: -10,
        max: 10,
        step: 0.1
      }),
      Text(h, { mt: "md" }).children("Step matched with marks"),
      RangeSlider(h, {
        key: "marked",
        value: model.marked,
        onChange: (range) => Msg.MovedMarked({ range }),
        step: 25,
        marks
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
