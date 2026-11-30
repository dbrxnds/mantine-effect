import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, ColorInput, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedColor: { value: Schema.String },
  FinishedColor: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ColorInputOnChangeEndDemo",
  model: Schema.Struct({ value: Schema.String, changeEndValue: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "#FFFFFF", changeEndValue: "#FFFFFF" }),
  update: {
    ChangedColor: ($, { value }) => $.evolve({ value }),
    FinishedColor: ($, { value }) => $.evolve({ changeEndValue: value })
  },
  view: (h, model) =>
    Box(h).children(
      Text(h, { mb: "md" }).children("Change end value: ", h.b.children(model.changeEndValue)),
      ColorInput(h, {
        label: "Pick color",
        placeholder: "Pick color",
        value: model.value,
        onChange: (value) => Msg.ChangedColor({ value }),
        onChangeEnd: (value) => Msg.FinishedColor({ value })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
