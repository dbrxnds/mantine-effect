import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Drawer, Group } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedOpenFirst: {},
  ClickedOpenSecond: {},
  RequestedCloseFirst: {},
  RequestedCloseSecond: {},
  ExitedSecond: {}
})

const empty = { title: "", message: "" }
const filled = { title: "Edit your profile", message: "Imagine a form here" }

export const Demo = Html.component({
  name: "DrawerTransitionEndDemo",
  model: Schema.Struct({
    firstOpened: Schema.Boolean,
    secondOpened: Schema.Boolean,
    drawerData: Schema.Struct({ title: Schema.String, message: Schema.String })
  }),
  message: Msg
}).make({
  init: () => ({ firstOpened: false, secondOpened: false, drawerData: empty }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenFirst: () => $.evolve({ firstOpened: true, drawerData: filled }),
      ClickedOpenSecond: () => $.evolve({ secondOpened: true, drawerData: filled }),
      // Clearing the data as the drawer closes empties it during its exit transition.
      RequestedCloseFirst: () => $.evolve({ firstOpened: false, drawerData: empty }),
      RequestedCloseSecond: () => $.evolve({ secondOpened: false }),
      // Clearing it once the exit transition has ended doesn't.
      ExitedSecond: () => $.evolve({ drawerData: empty })
    }),
  view: (h, model) =>
    h.div.children(
      Drawer(h, {
        key: "first",
        opened: model.firstOpened,
        onClose: Msg.RequestedCloseFirst(),
        transitionProps: { duration: 300, exitDuration: 1000 },
        title: model.drawerData.title,
        children: model.drawerData.message
      }),
      Drawer(h, {
        key: "second",
        opened: model.secondOpened,
        onClose: Msg.RequestedCloseSecond(),
        transitionProps: { duration: 300, exitDuration: 1000 },
        onExitTransitionEnd: Msg.ExitedSecond(),
        title: model.drawerData.title,
        children: model.drawerData.message
      }),
      Group(h).children(
        Button(h, { variant: "default", onPress: Msg.ClickedOpenFirst() }).children("Clear data in onClose"),
        Button(h, { variant: "default", onPress: Msg.ClickedOpenSecond() }).children(
          "Clear data in onExitTransitionEnd"
        )
      )
    )
})

export const meta = { centered: true, defaultExpanded: false }
