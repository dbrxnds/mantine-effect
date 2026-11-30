import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionBar, ActionBarDivider, Button, Group, Text } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedToggle: {}, RequestedClose: {} })

export const Demo = Html.component({
  name: "ActionBarCloseOnEscapeDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: {
    ClickedToggle: ($) => $.evolve({ opened: (opened) => !opened }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    h.div.children(
      Group(h, { justify: "center" }).children(
        Button(h, { onPress: Msg.ClickedToggle() }).children("Toggle action bar")
      ),
      ActionBar(h, {
        opened: model.opened,
        onClose: Msg.RequestedClose(),
        closeOnEscape: true,
        children: (actionBar) => [
          Text(h, { size: "sm" }).children("Press Escape to close this bar"),
          ActionBarDivider(h, { actionBar }),
          Button(h, { variant: "default", size: "compact-sm", onPress: Msg.RequestedClose() }).children("Close")
        ]
      })
    )
})
