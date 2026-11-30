import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, ColorInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedFirst: { value: Schema.String },
  ChangedSecond: { value: Schema.String }
})

export const Demo = Html.component({
  name: "ColorInputErrorDemo",
  model: Schema.Struct({ first: Schema.String, second: Schema.String }),
  message: Msg
}).make({
  init: () => ({ first: "", second: "" }),
  update: {
    ChangedFirst: ($, { value }) => $.evolve({ first: value }),
    ChangedSecond: ($, { value }) => $.evolve({ second: value })
  },
  view: (h, model) =>
    Box(h).children(
      ColorInput(h, {
        key: "boolean",
        label: "Boolean error",
        placeholder: "Boolean error",
        error: true,
        value: model.first,
        onChange: (value) => Msg.ChangedFirst({ value })
      }),
      ColorInput(h, {
        key: "message",
        mt: "md",
        label: "With error message",
        placeholder: "With error message",
        error: "Invalid name",
        value: model.second,
        onChange: (value) => Msg.ChangedSecond({ value })
      })
    )
})

export const meta = { maxWidth: 340, centered: true }
