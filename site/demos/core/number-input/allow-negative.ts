import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue } })

export const Demo = Html.component({
  name: "NumberInputAllowNegativeDemo",
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    NumberInput(h, {
      label: "Negative number are not allowed",
      placeholder: "Do not enter negative numbers",
      allowNegative: false,
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value })
    })
})

export const meta = { centered: true, maxWidth: 340 }
