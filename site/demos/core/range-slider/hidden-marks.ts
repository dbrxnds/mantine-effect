import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Text } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderHiddenMarksDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [25, 75] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, { range }) =>
    Box(h, { pb: "md" }).children(
      Text(h, { size: "sm", mb: "xs" }).children(
        `Hidden marks allow you to snap to specific values without displaying them visually. Current value: [${range[0]}, ${range[1]}]`
      ),
      RangeSlider(h, {
        value: range,
        onChange: (range) => Msg.MovedRange({ range }),
        min: 0,
        max: 100,
        step: 1,
        minRange: 10,
        restrictToMarks: true,
        marks: [
          { value: 0, label: "0%" },
          { value: 20, hidden: true },
          { value: 40, hidden: true },
          { value: 50, label: "50%" },
          { value: 60, hidden: true },
          { value: 80, hidden: true },
          { value: 100, label: "100%" }
        ]
      })
    )
})
