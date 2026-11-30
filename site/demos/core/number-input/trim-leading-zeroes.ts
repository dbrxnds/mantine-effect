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
  name: "NumberInputTrimLeadingZeroesDemo",
  model: Schema.Struct({ first: NumberValue, second: NumberValue }),
  message: Msg
}).make({
  init: () => ({ first: "00100", second: "00100" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedFirst: ({ value }) => $.evolve({ first: value }),
      UpdatedSecond: ({ value }) => $.evolve({ second: value })
    }),
  view: (h, model) =>
    h.div.children(
      NumberInput(h, {
        label: "Leading zeros removed on blur",
        placeholder: "Type 00100 and click outside",
        trimLeadingZeroesOnBlur: true,
        value: model.first,
        onChange: (value) => Msg.UpdatedFirst({ value })
      }),
      NumberInput(h, {
        label: "Leading zeros preserved",
        placeholder: "Type 00100 and click outside",
        trimLeadingZeroesOnBlur: false,
        mt: "md",
        value: model.second,
        onChange: (value) => Msg.UpdatedSecond({ value })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
