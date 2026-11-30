import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AngleSlider, Box, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  TurnedSlider: { value: Schema.Number },
  ReleasedSlider: { value: Schema.Number }
})

export const Demo = Html.component({
  name: "AngleSliderOnChangeEndDemo",
  model: Schema.Struct({ value: Schema.Number, endValue: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 0, endValue: 0 }),
  update: {
    TurnedSlider: ($, { value }) => $.evolve({ value }),
    ReleasedSlider: ($, { value }) => $.evolve({ endValue: value })
  },
  view: (h, model) =>
    Box(h).children(
      AngleSlider(h, {
        value: model.value,
        onChange: (value) => Msg.TurnedSlider({ value }),
        onChangeEnd: (value) => Msg.ReleasedSlider({ value })
      }),
      Text(h, { mt: "md" }).children(`Current value: ${model.value}`),
      Text(h).children(`End value: ${model.endValue}`)
    )
})

export const meta = { centered: true, maxWidth: 200 }
