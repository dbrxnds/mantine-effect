import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ActionBar, ActionBarCloseButton, Button, Group, Text } from "mantine-effect"

const Placement = Schema.Literals(["center", "left", "right"])

const Msg = UiSchema.TaggedEnum({
  ClickedToggle: { placement: Placement },
  RequestedClose: { placement: Placement }
})

export const Demo = Html.component({
  name: "ActionBarPlacementDemo",
  model: Schema.Struct({ center: Schema.Boolean, left: Schema.Boolean, right: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ center: false, left: false, right: false }),
  update: {
    ClickedToggle: ($, { placement }) => $.evolve({ [placement]: !$.model[placement] }),
    RequestedClose: ($, { placement }) => $.evolve({ [placement]: false })
  },
  view: (h, model) =>
    h.div.children(
      Group(h, { justify: "center" }).children(
        Button(h, { onPress: Msg.ClickedToggle({ placement: "center" }) }).children("Center (default)"),
        Button(h, { onPress: Msg.ClickedToggle({ placement: "left" }) }).children("Left"),
        Button(h, { onPress: Msg.ClickedToggle({ placement: "right" }) }).children("Right")
      ),
      // Three ActionBars under one parent: each needs a key.
      ActionBar(h, {
        key: "center",
        opened: model.center,
        onClose: Msg.RequestedClose({ placement: "center" }),
        children: (actionBar) => [
          Text(h, { size: "sm" }).children("Center position (default)"),
          ActionBarCloseButton(h, { actionBar })
        ]
      }),
      ActionBar(h, {
        key: "left",
        opened: model.left,
        onClose: Msg.RequestedClose({ placement: "left" }),
        position: { bottom: 30, left: 30 },
        styles: { root: { marginInline: "0" } },
        children: (actionBar) => [
          Text(h, { size: "sm" }).children("Left position"),
          ActionBarCloseButton(h, { actionBar })
        ]
      }),
      ActionBar(h, {
        key: "right",
        opened: model.right,
        onClose: Msg.RequestedClose({ placement: "right" }),
        position: { bottom: 30, right: 30 },
        styles: { root: { marginInline: "0" } },
        children: (actionBar) => [
          Text(h, { size: "sm" }).children("Right position"),
          ActionBarCloseButton(h, { actionBar })
        ]
      })
    )
})
