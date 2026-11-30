import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Slider, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ MovedSlider: { index: Schema.Number, value: Schema.Number } })

export const Demo = Html.component({
  name: "SliderLabelDemo",
  model: Schema.Struct({ values: Schema.Array(Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ values: [40, 40, 40, 40] }),
  update: {
    MovedSlider: ($, { index, value }) => $.evolve({ values: (values) => values.map((v, i) => (i === index ? value : v)) })
  },
  view: (h, model) => {
    const value = (index: number) => ({
      key: `slider-${index}`,
      value: model.values[index],
      onChange: (value: number) => Msg.MovedSlider({ index, value })
    })
    return Box(h).children(
      Text(h, { size: "sm" }).children("No label"),
      Slider(h, { ...value(0), label: null }),
      Text(h, { size: "sm", mt: "xl" }).children("Formatted label"),
      Slider(h, { ...value(1), label: (value) => `${value} °C` }),
      Text(h, { size: "sm", mt: "xl" }).children("Label always visible"),
      Slider(h, { ...value(2), labelAlwaysOn: true }),
      Text(h, { size: "sm", mt: "xl" }).children("Custom label transition"),
      Slider(h, {
        ...value(3),
        labelTransitionProps: { transition: "skew-down", duration: 150, timingFunction: "linear" }
      })
    )
  }
})

export const meta = { centered: true, maxWidth: 400 }
