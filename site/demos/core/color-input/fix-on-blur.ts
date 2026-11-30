import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorInputFixOnBlurDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { ChangedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorInput(h, {
      fixOnBlur: false,
      label: "Value is not fixed on blur",
      placeholder: "May contain invalid value",
      value: model.value,
      onChange: (value) => Msg.ChangedColor({ value })
    })
})

export const meta = { centered: true, maxWidth: 340 }
