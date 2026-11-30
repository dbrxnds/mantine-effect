import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({
  UpdatedFirst: { value: NumberValue },
  UpdatedSecond: { value: NumberValue }
})

export const Demo = Html.component({
  name: "NumberInputThousandsSeparatorDemo",
  model: Schema.Struct({ first: NumberValue, second: NumberValue }),
  message: Msg
}).make({
  init: () => ({ first: 1_000_000, second: 1_000_000 }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedFirst: ({ value }) => $.evolve({ first: value }),
      UpdatedSecond: ({ value }) => $.evolve({ second: value })
    }),
  view: (h, model) =>
    h.div.children(
      NumberInput(h, {
        label: "Thousands are separated with a comma",
        placeholder: "Thousands are separated with a comma",
        thousandSeparator: ",",
        value: model.first,
        onChange: (value) => Msg.UpdatedFirst({ value })
      }),
      NumberInput(h, {
        label: "Thousands are separated with a space",
        placeholder: "Thousands are separated with a space",
        thousandSeparator: " ",
        mt: "md",
        value: model.second,
        onChange: (value) => Msg.UpdatedSecond({ value })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
