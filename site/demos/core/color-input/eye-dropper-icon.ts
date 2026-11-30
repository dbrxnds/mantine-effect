import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorInput } from "mantine-effect"
import { CrosshairIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({ ChangedColor: { value: Schema.String } })

export const Demo = Html.component({
  name: "ColorInputEyeDropperIconDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: { ChangedColor: ($, { value }) => $.evolve({ value }) },
  view: (h, model) =>
    ColorInput(h, {
      eyeDropperIcon: CrosshairIcon(h, { size: 18 }),
      label: "With custom eye dropper icon",
      placeholder: "Pick color",
      value: model.value,
      onChange: (value) => Msg.ChangedColor({ value })
    })
})

export const meta = { centered: true, maxWidth: 340 }
