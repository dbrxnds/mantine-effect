import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, RangeSlider, Slider } from "mantine-effect"

function valueLabelFormat(value: number) {
  const units = ["KB", "MB", "GB", "TB"]
  let unitIndex = 0
  let scaledValue = value
  while (scaledValue >= 1024 && unitIndex < units.length - 1) {
    unitIndex += 1
    scaledValue /= 1024
  }
  return `${scaledValue} ${units[unitIndex]}`
}

const getScale = (v: number) => 2 ** v

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({
  MovedSlider: { value: Schema.Number },
  MovedRange: { range: Range }
})

export const Demo = Html.component({
  name: "SliderScaleDemo",
  model: Schema.Struct({ value: Schema.Number, range: Range }),
  message: Msg
}).make({
  init: () => ({ value: 10, range: [10, 20] as const }),
  update: {
    MovedSlider: ($, { value }) => $.evolve({ value }),
    MovedRange: ($, { range }) => $.evolve({ range })
  },
  view: (h, model) =>
    Box(h).children(
      Slider(h, {
        key: "slider",
        scale: getScale,
        step: 1,
        min: 2,
        max: 30,
        labelAlwaysOn: true,
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        label: valueLabelFormat
      }),
      RangeSlider(h, {
        key: "range",
        mt: 50,
        scale: getScale,
        step: 1,
        min: 2,
        max: 30,
        labelAlwaysOn: true,
        value: model.range,
        onChange: (range) => Msg.MovedRange({ range }),
        label: valueLabelFormat
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
