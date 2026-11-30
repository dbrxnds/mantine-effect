import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Random, Schema } from "effect"
import { Button, Group, RollingNumber } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedIncrement: {},
  ClickedDecrement: {},
  ClickedRandom: {},
  CompletedDrawRandomValue: { value: Schema.Number }
})

// Randomness is an effect, so a Command draws the number.
const DrawRandomValue = Command.make("rolling-number/DrawRandomValue", { args: {} }, () =>
  Random.nextIntBetween(0, 10000).pipe(Effect.map((value) => Msg.CompletedDrawRandomValue({ value }))))

export const Demo = Html.component({
  name: "RollingNumberUsageDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 1234 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedIncrement: () => $.evolve({ value: (v) => v + 1 }),
      ClickedDecrement: () => $.evolve({ value: (v) => v - 1 }),
      ClickedRandom: () => $.run(DrawRandomValue.make({})),
      CompletedDrawRandomValue: ({ value }) => $.evolve({ value })
    }),
  view: (h, model) =>
    h.div.children(
      // The `key` mounts the state that rolls the digits from the previous value
      RollingNumber(h, { key: "value", value: model.value, fz: "36px" }),
      Group(h, { mt: "md" }).children(
        Button(h, { onPress: Msg.ClickedIncrement() }).children("Increment"),
        Button(h, { onPress: Msg.ClickedDecrement() }).children("Decrement"),
        Button(h, { onPress: Msg.ClickedRandom() }).children("Random")
      )
    )
})
