import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Button,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  DrawerRoot,
  DrawerTitle
} from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpenDrawer: {}, RequestedCloseDrawer: {} })

export const Demo = Html.component({
  name: "DrawerCompositionDemo",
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
      DrawerRoot(h, {
        opened: model.opened,
        onClose: Msg.RequestedCloseDrawer(),
        children: (drawer) => [
          DrawerOverlay(drawer),
          DrawerContent(drawer).children(
            DrawerHeader(drawer).children(
              DrawerTitle(drawer).children("Drawer title"),
              DrawerCloseButton(drawer)
            ),
            DrawerBody(drawer).children("Drawer content")
          )
        ]
      }),
      Button(h, { variant: "default", onPress: Msg.ClickedOpenDrawer() }).children("Open Drawer")
    )
})

export const meta = { centered: true }
