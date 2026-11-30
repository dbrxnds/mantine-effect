import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Collapse, Stack, Typography } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {} })

export const Demo = Html.component({
  name: "CollapseHorizontalDemo",
  model: Schema.Struct({ expanded: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ expanded: false }),
  update: ($) => $.evolve({ expanded: (expanded) => !expanded }),
  view: (h, model) =>
    Stack(h, { h: 240, align: "flex-start" }).children(
      Button(h, { onPress: Msg.ClickedToggle(), w: "fit-content" }).children(model.expanded ? "Collapse" : "Expand"),
      Collapse(h, {
        expanded: model.expanded,
        orientation: "horizontal",
        children: Typography(h, { bg: "var(--mantine-color-blue-light)", p: "xs", bdrs: "md", w: 200 }).children(
          "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
        )
      })
    )
})
