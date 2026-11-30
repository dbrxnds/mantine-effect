import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, decrementNumber, Group, incrementNumber, NumberInput } from "mantine-effect"

const NumberValue = Schema.Union([Schema.Number, Schema.String, Schema.BigInt])

const Msg = UiSchema.TaggedEnum({ UpdatedValue: { value: NumberValue }, ClickedDecrement: {}, ClickedIncrement: {} })

// The same options go to the input and to the step helpers, as Mantine's handlers use the input's.
const stepOptions = { step: 2, min: 10, max: 20 }

export const Demo = Html.component({
  name: "NumberInputHandlersDemo",
  model: Schema.Struct({ value: NumberValue }),
  message: Msg
}).make({
  init: () => ({ value: 15 }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedValue: ({ value }) => $.evolve({ value }),
      ClickedDecrement: () => $.evolve({ value: (value) => decrementNumber(value, stepOptions)?.value ?? value }),
      ClickedIncrement: () => $.evolve({ value: (value) => incrementNumber(value, stepOptions)?.value ?? value })
    }),
  view: (h, model) =>
    h.div.children(
      NumberInput(h, {
        label: "Click buttons to change value",
        placeholder: "Click the buttons",
        ...stepOptions,
        value: model.value,
        onChange: (value) => Msg.UpdatedValue({ value })
      }),
      Group(h, { mt: "md", justify: "center" }).children(
        Button(h, { variant: "default", onPress: Msg.ClickedDecrement() }).children("Decrement by 2"),
        Button(h, { variant: "default", onPress: Msg.ClickedIncrement() }).children("Increment by 2")
      )
    )
})

export const meta = { centered: true, maxWidth: 340 }
