import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorInputSuccessDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { ChangedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorInput(h, {
      label: "Color",
      placeholder: "Color",
      success: "Color accepted",
      value: model.value,
      onChange: (value) => Msg.ChangedColor({ value })
    })
})

export const meta = { maxWidth: 340, centered: true }
