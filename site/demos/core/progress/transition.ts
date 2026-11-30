import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Random, Schema } from "effect"
import { Button, Progress } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedRandom: {},
  CompletedDrawRandomValue: { value: Schema.Number }
})

// Randomness is an effect, so a Command draws the number.
const DrawRandomValue = Command.make("progress/DrawRandomValue", { args: {} }, () =>
  Random.next.pipe(Effect.map((random) => Msg.CompletedDrawRandomValue({ value: random * 100 }))))

export const Demo = Html.component({
  name: "ProgressTransitionDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 50 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedRandom: () => $.run(DrawRandomValue.make({})),
      CompletedDrawRandomValue: ({ value }) => $.evolve({ value })
    }),
  view: (h, model) =>
    h.div.children(
      Progress(h, { value: model.value, size: "lg", transitionDuration: 200 }),
      Button(h, { onPress: Msg.ClickedRandom(), mt: "md" }).children("Set random value")
    )
})

export const meta = { centered: true, maxWidth: 400 }
