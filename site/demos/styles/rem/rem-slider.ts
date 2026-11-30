import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { Slider } from "mantine-effect"

// Sets the font-size of <html> while it runs, and restores it when it stops:
// when the value changes, or when the demo leaves the page.
const rootFontSize = (percent: number) =>
  Subscription.make("rootFontSize", percent, (percent) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          document.documentElement.style.fontSize = `${percent}%`
        }),
        () =>
          Effect.sync(() => {
            document.documentElement.style.fontSize = ""
          })
      )
    ))

const Msg = UiSchema.TaggedEnum({ MovedFontSize: { percent: Schema.Number } })

export const Demo = Html.component({
  name: "RemRemSliderDemo",
  model: Schema.Struct({ percent: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ percent: 100 }),
  update: ($, message) => Msg.match(message, { MovedFontSize: ({ percent }) => $.evolve({ percent }) }),
  subscriptions: ({ model }) => [model.percent !== 100 && rootFontSize(model.percent)],
  view: (h, model) =>
    Slider(h, {
      value: model.percent,
      min: 70,
      max: 130,
      onChange: (percent) => Msg.MovedFontSize({ percent })
    })
})

export const meta = { maxWidth: 340, centered: true }
