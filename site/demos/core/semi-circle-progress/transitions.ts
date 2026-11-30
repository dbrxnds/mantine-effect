import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Random, Schema } from "effect"
import { Button, SemiCircleProgress } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedRandom: {},
  CompletedDrawRandomValue: { value: Schema.Number }
})

// Randomness is an effect, so a Command draws the number.
const DrawRandomValue = Command.make("semi-circle-progress/DrawRandomValue", { args: {} }, () =>
  Random.nextIntBetween(0, 99).pipe(Effect.map((value) => Msg.CompletedDrawRandomValue({ value }))))

export const Demo = Html.component({
  name: "SemiCircleProgressTransitionsDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 30 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedRandom: () => $.run(DrawRandomValue.make({})),
      CompletedDrawRandomValue: ({ value }) => $.evolve({ value })
    }),
  view: (h, { value }) =>
    h.div.children(
      SemiCircleProgress(h, { value, transitionDuration: 250, label: `${value}%` }),
      Button(h, { onPress: Msg.ClickedRandom(), mt: "xl", fullWidth: true }).children("Set random value")
    )
})

export const meta = { centered: true }
