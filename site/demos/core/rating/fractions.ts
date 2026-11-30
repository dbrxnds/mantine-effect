import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, Rating, Stack } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ Rated: { fractions: Schema.Number, value: Schema.Number } })

export const Demo = Html.component({
  name: "RatingFractionsDemo",
  model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.Number) }),
  message: Msg
}).make({
  init: () => ({ values: { 2: 1.5, 3: 2.33333333, 4: 3.75 } }),
  update: {
    Rated: ($, { fractions, value }) => $.evolve({ values: (values) => ({ ...values, [fractions]: value }) })
  },
  view: (h, model) =>
    Stack(h).children(
      ...[2, 3, 4].map((fractions) =>
        Group(h).children(
          h.div.children(`Fractions: ${fractions}`),
          Rating(h, {
            key: `fractions-${fractions}`,
            fractions,
            value: model.values[fractions],
            onChange: (value) => Msg.Rated({ fractions, value })
          })
        )
      )
    )
})
