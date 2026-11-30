import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Random, Schema } from "effect"
import { Button, Group, RollingNumber, Stack, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedRandom: {},
  CompletedDrawRandomValue: { value: Schema.Number }
})

// Randomness is an effect, so a Command draws the number.
const DrawRandomValue = Command.make("rolling-number/DrawRandomDurationValue", { args: {} }, () =>
  Random.nextIntBetween(0, 1000).pipe(Effect.map((value) => Msg.CompletedDrawRandomValue({ value }))))

export const Demo = Html.component({
  name: "RollingNumberDurationDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 500 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedRandom: () => $.run(DrawRandomValue.make({})),
      CompletedDrawRandomValue: ({ value }) => $.evolve({ value })
    }),
  view: (h, model) =>
    Stack(h).children(
      h.div.children(
        Text(h, { size: "sm", c: "dimmed" }).children("200ms"),
        RollingNumber(h, { key: "fast", value: model.value, animationDuration: 200, fz: "28px" })
      ),
      h.div.children(
        Text(h, { size: "sm", c: "dimmed" }).children("600ms (default)"),
        RollingNumber(h, { key: "default", value: model.value, animationDuration: 600, fz: "28px" })
      ),
      h.div.children(
        Text(h, { size: "sm", c: "dimmed" }).children("1200ms"),
        RollingNumber(h, { key: "slow", value: model.value, animationDuration: 1200, fz: "28px" })
      ),
      Group(h).children(Button(h, { onPress: Msg.ClickedRandom() }).children("Random"))
    )
})
