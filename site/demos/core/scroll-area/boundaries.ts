import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Badge, Box, Group, ScrollArea, Stack, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ReachedTop: {},
  ReachedBottom: {},
  ReachedLeft: {},
  ReachedRight: {}
})

export const Demo = Html.component({
  name: "ScrollAreaBoundariesDemo",
  model: Schema.Struct({ top: Schema.Number, bottom: Schema.Number, left: Schema.Number, right: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  update: {
    ReachedTop: ($) => $.evolve({ top: (c) => c + 1 }),
    ReachedBottom: ($) => $.evolve({ bottom: (c) => c + 1 }),
    ReachedLeft: ($) => $.evolve({ left: (c) => c + 1 }),
    ReachedRight: ($) => $.evolve({ right: (c) => c + 1 })
  },
  view: (h, model) =>
    Stack(h, { align: "center" }).children(
      Group(h).children(
        Badge(h, { color: "blue" }).children(`Top: ${model.top}`),
        Badge(h, { color: "green" }).children(`Bottom: ${model.bottom}`),
        Badge(h, { color: "orange" }).children(`Left: ${model.left}`),
        Badge(h, { color: "grape" }).children(`Right: ${model.right}`)
      ),
      ScrollArea(h, {
        h: 200,
        w: 300,
        onTopReached: Msg.ReachedTop(),
        onBottomReached: Msg.ReachedBottom(),
        onLeftReached: Msg.ReachedLeft(),
        onRightReached: Msg.ReachedRight(),
        children: Box(h, { w: 600 }).children(
          Array.from({ length: 50 }, (_, i) =>
            Text(h).children(`Line ${i + 1} - This is a long line that requires horizontal scrolling`))
        )
      })
    )
})
