import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Text } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderMinRangeDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [30, 60] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, { range }) =>
    Box(h).children(
      Text(h, { size: "sm", mb: "xs" }).children("Minimum range: 20 (thumbs must be at least 20 units apart)"),
      RangeSlider(h, { value: range, onChange: (range) => Msg.MovedRange({ range }), minRange: 20 }),
      Text(h, { size: "sm", mt: "xs" }).children(`Value: [${range[0]}, ${range[1]}] - Range: ${range[1] - range[0]}`)
    )
})
