import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "mantine-effect"
import { CurrencyEthIcon } from "#icons"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({
  UpdatedFirst: { value: NumberValue },
  UpdatedSecond: { value: NumberValue }
})

export const Demo = Html.component({
  name: "NumberInputSectionsDemo",
  model: Schema.Struct({ first: NumberValue, second: NumberValue }),
  message: Msg
}).make({
  init: () => ({ first: "", second: "" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedFirst: ({ value }) => $.evolve({ first: value }),
      UpdatedSecond: ({ value }) => $.evolve({ second: value })
    }),
  view: (h, model) => {
    const icon = CurrencyEthIcon(h, { size: 20 })
    return h.div.children(
      NumberInput(h, {
        leftSection: icon,
        label: "With left section",
        placeholder: "With left section",
        value: model.first,
        onChange: (value) => Msg.UpdatedFirst({ value })
      }),
      NumberInput(h, {
        rightSection: icon,
        label: "With right section",
        placeholder: "With right section",
        mt: "md",
        value: model.second,
        onChange: (value) => Msg.UpdatedSecond({ value })
      })
    )
  }
})

export const meta = { centered: true, maxWidth: 340 }
