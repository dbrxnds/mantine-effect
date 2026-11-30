import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Random, Schema } from "effect"
import { Button, Group, RollingNumber } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedAdd: {},
  ClickedSubtract: {},
  ClickedRandom: {},
  CompletedDrawRandomValue: { value: Schema.Number }
})

// Randomness is an effect, so a Command draws the number.
const DrawRandomValue = Command.make("rolling-number/DrawRandomPrice", { args: {} }, () =>
  Random.next.pipe(Effect.map((random) => Msg.CompletedDrawRandomValue({ value: +(random * 10000).toFixed(2) }))))

export const Demo = Html.component({
  name: "RollingNumberPrefixDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 99.99 }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedAdd: () => $.evolve({ value: (v) => +(v + 10.5).toFixed(2) }),
      ClickedSubtract: () => $.evolve({ value: (v) => +(v - 10.5).toFixed(2) }),
      ClickedRandom: () => $.run(DrawRandomValue.make({})),
      CompletedDrawRandomValue: ({ value }) => $.evolve({ value })
    }),
  view: (h, model) =>
    h.div.children(
      RollingNumber(h, {
        key: "price",
        value: model.value,
        prefix: "$ ",
        suffix: " USD",
        decimalScale: 2,
        fixedDecimalScale: true,
        thousandSeparator: true,
        fz: "32px"
      }),
      Group(h, { mt: "md" }).children(
        Button(h, { onPress: Msg.ClickedAdd() }).children("+10.50"),
        Button(h, { onPress: Msg.ClickedSubtract() }).children("-10.50"),
        Button(h, { onPress: Msg.ClickedRandom() }).children("Random")
      )
    )
})
