import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue } })

export const Demo = Html.component({
  name: "NumberInputBigIntDemo",
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: BigInt("12345678901234567890") }),
  update: ($, message) => Msg.match(message, { UpdatedValue: ({ value }) => $.evolve({ value }) }),
  view: (h, model) =>
    NumberInput(h, {
      label: "BigInt value",
      description: "BigInt mode is inferred from value",
      value: model.value,
      onChange: (value) => Msg.UpdatedValue({ value }),
      step: BigInt(10),
      min: BigInt(0),
      thousandSeparator: ",",
      prefix: "$"
    })
})

export const meta = { centered: true, maxWidth: 420 }
