import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, Slider, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  MovedSlider: { value: Schema.Number },
  ReleasedSlider: { value: Schema.Number }
})

export const Demo = Html.component({
  name: "SliderChangeEndDemo",
  model: Schema.Struct({ value: Schema.Number, endValue: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 50, endValue: 50 }),
  update: {
    MovedSlider: ($, { value }) => $.evolve({ value }),
    ReleasedSlider: ($, { value }) => $.evolve({ endValue: value })
  },
  view: (h, model) =>
    Box(h, { maw: 400, mx: "auto" }).children(
      Slider(h, {
        value: model.value,
        onChange: (value) => Msg.MovedSlider({ value }),
        onChangeEnd: (value) => Msg.ReleasedSlider({ value })
      }),
      Text(h, { mt: "md", size: "sm" }).children("onChange value: ", h.b.children(String(model.value))),
      Text(h, { mt: 5, size: "sm" }).children("onChangeEnd value: ", h.b.children(String(model.endValue)))
    )
})
