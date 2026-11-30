import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Group, Modal } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ClickedOpenFirst: {},
  RequestedCloseFirst: {},
  ClickedOpenSecond: {},
  RequestedCloseSecond: {},
  EndedSecondExitTransition: {}
})

const empty = { title: "", message: "" }
const profile = { title: "Edit your profile", message: "Imagine a form here" }

export const Demo = Html.component({
  name: "ModalTransitionEndDemo",
  model: Schema.Struct({
    firstOpened: Schema.Boolean,
    secondOpened: Schema.Boolean,
    modalData: Schema.Struct({ title: Schema.String, message: Schema.String })
  }),
  message: Msg
}).make({
  init: () => ({ firstOpened: false, secondOpened: false, modalData: empty }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpenFirst: () => $.evolve({ firstOpened: true, modalData: profile }),
      // Clears the data at once: the title and the message vanish while the modal fades out.
      RequestedCloseFirst: () => $.evolve({ firstOpened: false, modalData: empty }),
      ClickedOpenSecond: () => $.evolve({ secondOpened: true, modalData: profile }),
      RequestedCloseSecond: () => $.evolve({ secondOpened: false }),
      // Clears the data once the exit transition has ended.
      EndedSecondExitTransition: () => $.evolve({ modalData: empty })
    }),
  view: (h, model) =>
    h.div.children(
      Modal(h, {
        key: "first",
        opened: model.firstOpened,
        onClose: Msg.RequestedCloseFirst(),
        transitionProps: { duration: 300, exitDuration: 1000, transition: "fade-down" },
        title: model.modalData.title,
        children: model.modalData.message
      }),
      Modal(h, {
        key: "second",
        opened: model.secondOpened,
        onClose: Msg.RequestedCloseSecond(),
        transitionProps: { duration: 300, exitDuration: 1000, transition: "fade-down" },
        onExitTransitionEnd: Msg.EndedSecondExitTransition(),
        title: model.modalData.title,
        children: model.modalData.message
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
