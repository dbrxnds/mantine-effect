import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, Group } from "mantine-effect"

const sizes = ["xs", "sm", "md", "lg", "xl", "100%", "40rem", "25%"]

const Msg = UiSchema.TaggedEnum({
  ClickedOpenDrawer: { size: Schema.String },
  RequestedCloseDrawer: {}
})

export const Demo = Html.component({
  name: "DrawerSizesDemo",
  model: Schema.Struct({ opened: Schema.Boolean, size: Schema.String }),
  message: Msg
}).make({
  init: () => ({ opened: false, size: "md" }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenDrawer: ({ size }) => $.evolve({ opened: true, size }),
      RequestedCloseDrawer: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Drawer(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseDrawer(),
        padding: "md",
        size: model.size,
        withCloseButton: false,
        children: "Press escape to close the drawer"
      }),
      Group(h, { justify: "center" }).children(
        sizes.map((size) =>
          Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer({ size }) }).children(size)
        )
      )
    )
})
