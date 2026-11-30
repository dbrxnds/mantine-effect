import { UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, DEFAULT_THEME } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedSm: { matches: Schema.Boolean },
  ChangedLg: { matches: Schema.Boolean }
})

export const Demo = Html.component({
  name: "ResponsiveUseMatchesHookDemo",
  model: Schema.Struct({ sm: Schema.Boolean, lg: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ sm: false, lg: false }),
  update: ($, message) =>
    Msg.match(message, {
      ChangedSm: ({ matches }) => $.evolve({ sm: matches }),
      ChangedLg: ({ matches }) => $.evolve({ lg: matches })
    }),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(`(min-width: ${DEFAULT_THEME.breakpoints.sm})`, (matches) => Msg.ChangedSm({ matches })),
    HtmlSubscription.onMediaQuery(`(min-width: ${DEFAULT_THEME.breakpoints.lg})`, (matches) => Msg.ChangedLg({ matches }))
  ],
  view: (h, model) =>
    Box(h, { bg: model.lg ? "red.9" : model.sm ? "orange.9" : "blue.9", c: "white", p: "xl" }).children(
      "Box with color that changes based on screen size"
    )
})
