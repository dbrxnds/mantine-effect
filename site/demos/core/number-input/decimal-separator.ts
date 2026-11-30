import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue } })

export const Demo = Html.component({
  name: "NumberInputDecimalSeparatorDemo",
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: 20.573 }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    NumberInput(h, {
      label: "Custom decimal separator",
      placeholder: "You can change it",
      decimalSeparator: ",",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value })
    })
})

export const meta = { centered: true, maxWidth: 340 }
