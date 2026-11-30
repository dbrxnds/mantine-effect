import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { JsonInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "JsonInputSuccessDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    JsonInput(h, {
      label: "JSON config",
      placeholder: "JSON config",
      success: "Valid JSON",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value })
    })
})

export const meta = { centered: true, maxWidth: 340 }
