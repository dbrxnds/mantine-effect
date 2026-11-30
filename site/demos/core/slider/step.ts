import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Slider, Text } from "mantine-effect"

const marks = [
  { value: 0, label: "xs" },
  { value: 25, label: "sm" },
  { value: 50, label: "md" },
  { value: 75, label: "lg" },
  { value: 100, label: "xl" }
]

const Msg = UiSchema.TaggedEnum({
  MovedDecimal: { value: Schema.Number },
  MovedMarked: { value: Schema.Number }
})

export const Demo = Html.component({
  name: "SliderStepDemo",
  model: Schema.Struct({ decimal: Schema.Number, marked: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ decimal: 0, marked: 50 }),
  update: {
    MovedDecimal: ($, { value }) => $.evolve({ decimal: value }),
    MovedMarked: ($, { value }) => $.evolve({ marked: value })
  },
  view: (h, model) =>
    Box(h).children(
      Text(h).children("Decimal step"),
      Slider(h, {
        key: "decimal",
        value: model.decimal,
        onChange: (value) => Msg.MovedDecimal({ value }),
        min: -10,
        max: 10,
        label: (value) => value.toFixed(1),
        step: 0.1,
        styles: { markLabel: { display: "none" } }
      }),
      Text(h, { mt: "md" }).children("Step matched with marks"),
      Slider(h, {
        key: "marked",
        value: model.marked,
        onChange: (value) => Msg.MovedMarked({ value }),
        label: (val) => marks.find((mark) => mark.value === val)!.label,
        step: 25,
        marks,
        styles: { markLabel: { display: "none" } }
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
