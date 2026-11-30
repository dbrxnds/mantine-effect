import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Text, Textarea } from "mantine-effect"

const maxLength = 500

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: Schema.String } })

export const Demo = Html.component({
  name: "TextareaBottomSectionDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) =>
    Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value: value.slice(0, maxLength) }) }),
  view: (h, model) =>
    Textarea(h, {
      label: "Your message",
      placeholder: "Type your message...",
      autosize: true,
      minRows: 4,
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      bottomSection: Text(h, { size: "xs", c: "dimmed" }).children(`${model.value.length}/${maxLength} characters`)
    })
})

export const meta = { centered: true, maxWidth: 340 }
