import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Slider } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  MovedFirst: { value: Schema.Number },
  MovedSecond: { value: Schema.Number }
})

export const Demo = Html.component({
  name: "SliderMarksDemo",
  model: Schema.Struct({ first: Schema.Number, second: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ first: 40, second: 40 }),
  update: {
    MovedFirst: ($, { value }) => $.evolve({ first: value }),
    MovedSecond: ($, { value }) => $.evolve({ second: value })
  },
  view: (h, model) =>
    Box(h).children(
      Slider(h, {
        key: "first",
        value: model.first,
        onChange: (value) => Msg.MovedFirst({ value }),
        marks: [{ value: 10 }, { value: 40 }, { value: 95 }],
        mb: 32
      }),
      Slider(h, {
        key: "second",
        value: model.second,
        onChange: (value) => Msg.MovedSecond({ value }),
        mb: 32,
        marks: [{ value: 20, label: "20%" }, { value: 50, label: "50%" }, { value: 80, label: "80%" }]
      })
    )
})

export const meta = { centered: true, maxWidth: 400 }
