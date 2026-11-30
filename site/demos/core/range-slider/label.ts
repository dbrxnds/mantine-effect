import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Text } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { index: Schema.Number, range: Range } })

export const Demo = Html.component({
  name: "RangeSliderLabelDemo",
  model: Schema.Struct({ ranges: Schema.Array(Range) }),
  message: Msg
}).make({
  init: () => ({ ranges: [[20, 60], [20, 60], [20, 60], [20, 60]] as const }),
  update: {
    MovedRange: ($, { index, range }) => $.evolve({ ranges: (ranges) => ranges.map((r, i) => (i === index ? range : r)) })
  },
  view: (h, model) => {
    const value = (index: number) => ({
      key: `slider-${index}`,
      value: model.ranges[index],
      onChange: (range: readonly [number, number]) => Msg.MovedRange({ index, range })
    })
    return Box(h).children(
      Text(h, { size: "sm" }).children("No label"),
      RangeSlider(h, { ...value(0), label: null }),
      Text(h, { size: "sm", mt: "xl" }).children("Formatted label"),
      RangeSlider(h, { ...value(1), label: (value) => `${value} °C` }),
      Text(h, { size: "sm", mt: "xl" }).children("Label always visible"),
      RangeSlider(h, { ...value(2), labelAlwaysOn: true }),
      Text(h, { size: "sm", mt: "xl" }).children("Custom label transition"),
      RangeSlider(h, {
        ...value(3),
        labelTransitionProps: { transition: "skew-down", duration: 150, timingFunction: "linear" }
      })
    )
  }
})

export const meta = { centered: true, maxWidth: 400 }
