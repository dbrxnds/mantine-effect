import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, ScrollAreaAutosize } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenDrawer: {}, RequestedCloseDrawer: {} })

export const Demo = Html.component({
  name: "DrawerScrollareaDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenDrawer: () => $.evolve({ opened: true }),
      RequestedCloseDrawer: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    h.div.children(
      Drawer(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseDrawer(),
        title: "Header is sticky",
        scrollAreaComponent: ({ style, children }) => ScrollAreaAutosize(h, { style, children }),
        children: Array.from({ length: 100 }, () => h.p.children("Drawer with scroll"))
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer() }).children("Open Drawer")
    )
})

export const meta = { centered: true }
