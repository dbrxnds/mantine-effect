import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, Group } from "mantine-effect"

const Position = Schema.Literals(["top", "left", "right", "bottom"])

const Msg = UiSchema.TaggedEnum({
  ClickedOpenDrawer: { position: Position },
  RequestedCloseDrawer: {}
})

export const Demo = Html.component({
  name: "DrawerPositionsDemo",
  model: Schema.Struct({ opened: Schema.Boolean, position: Position }),
  message: Msg
}).make({
  init: () => ({ opened: false, position: "top" as const }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenDrawer: ({ position }) => $.evolve({ opened: true, position }),
      RequestedCloseDrawer: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Drawer(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseDrawer(),
        padding: "md",
        position: model.position,
        withCloseButton: false,
        children: "Press escape to close the drawer"
      }),
      Group(h, { justify: "center" }).children(
        Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer({ position: "left" }) }).children("Left"),
        Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer({ position: "right" }) }).children("Right"),
        Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer({ position: "top" }) }).children("Top"),
        Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer({ position: "bottom" }) }).children("Bottom")
      )
    )
})
