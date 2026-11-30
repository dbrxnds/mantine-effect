import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { JsonInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "JsonInputUsageDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    JsonInput(h, {
      label: "Your package.json",
      placeholder: "Textarea will autosize to fit the content",
      validationError: "Invalid JSON",
      formatOnBlur: true,
      autosize: true,
      minRows: 4,
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value })
    })
})
