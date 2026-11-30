import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Text } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderMaxRangeDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [20, 80] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, { range }) =>
    Box(h).children(
      Text(h, { size: "sm", mb: "xs" }).children("Maximum range: 50 (selection cannot be wider than 50 units)"),
      RangeSlider(h, { value: range, onChange: (range) => Msg.MovedRange({ range }), maxRange: 50 }),
      Text(h, { size: "sm", mt: "xs" }).children(`Value: [${range[0]}, ${range[1]}] - Range: ${range[1] - range[0]}`)
    )
})
