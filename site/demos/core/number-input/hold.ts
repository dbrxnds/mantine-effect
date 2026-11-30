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
  name: "NumberInputHoldDemo",
  model: Schema.Struct({ first: NumberValue, second: NumberValue }),
  message: Msg
}).make({
  init: () => ({ first: "", second: "" }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedFirst: ({ value }) => $.evolve({ first: value }),
      UpdatedSecond: ({ value }) => $.evolve({ second: value })
    }),
  view: (h, model) =>
    h.div.children(
      NumberInput(h, {
        label: "Step on hold",
        description: "Step value when clicking and holding increment/decrement buttons",
        stepHoldDelay: 500,
        stepHoldInterval: 100,
        value: model.first,
        onChange: (value) => Msg.UpdatedFirst({ value })
      }),
      NumberInput(h, {
        label: "Step the value with interval function",
        description: "Steps get faster over time when holding the control button",
        stepHoldDelay: 500,
        stepHoldInterval: (t) => Math.max(1000 / t ** 2, 25),
        value: model.second,
        onChange: (value) => Msg.UpdatedSecond({ value })
      })
    )
})

export const meta = { centered: true, maxWidth: 340 }
