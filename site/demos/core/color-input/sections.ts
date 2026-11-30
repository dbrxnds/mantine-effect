import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, ColorInput } from "mantine-effect"
import { EyedropperIcon } from "#icons"

const Msg = UiSchema.TaggedEnum({
  ChangedLeft: { value: Schema.String },
  ChangedRight: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ColorInputSectionsDemo",
  model: Schema.Struct({ left: Schema.String, right: Schema.String }),
  message: Msg
}).make({
  init: () => ({ left: "", right: "" }),
  update: {
    ChangedLeft: ($, { value }) => $.evolve({ left: value }),
    ChangedRight: ($, { value }) => $.evolve({ right: value })
  },
  view: (h, model) => {
    const icon = EyedropperIcon(h, { size: 18 })
    return Box(h).children(
      ColorInput(h, {
        key: "left",
        label: "With custom left section",
        placeholder: "Replaces color swatch",
        leftSection: icon,
        leftSectionPointerEvents: "none",
        withEyeDropper: false,
        value: model.left,
        onChange: (value) => Msg.ChangedLeft({ value })
      }),
      ColorInput(h, {
        key: "right",
        label: "With custom right section",
        placeholder: "Replaces eye dropper",
        rightSection: icon,
        rightSectionPointerEvents: "none",
        mt: "md",
        value: model.right,
        onChange: (value) => Msg.ChangedRight({ value })
      })
    )
  }
})

export const meta = { centered: true, maxWidth: 340 }
