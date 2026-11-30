import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RangeSlider } from "mantine-effect"

const Range = Schema.Tuple([Schema.Number, Schema.Number])

const Msg = UiSchema.TaggedEnum({ MovedRange: { range: Range } })

export const Demo = Html.component({
  name: "RangeSliderDomainDemo",
  model: Schema.Struct({ range: Range }),
  message: Msg
}).make({
  init: () => ({ range: [25, 75] as const }),
  update: { MovedRange: ($, { range }) => $.evolve({ range }) },
  view: (h, model) =>
    RangeSlider(h, {
      domain: [0, 100],
      min: 10,
      max: 90,
      value: model.range,
      onChange: (range) => Msg.MovedRange({ range }),
      mb: 40,
      marks: [{ value: 10, label: "min" }, { value: 90, label: "max" }]
    })
})

export const meta = { maxWidth: 400, centered: true }
