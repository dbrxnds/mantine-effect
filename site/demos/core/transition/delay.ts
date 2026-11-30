import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button, Flex, Paper, Transition } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ClickedOpen: {}, ClickedDropdown: {} })

export const Demo = Html.component({
  name: "TransitionDelayDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpen: () => $.evolve({ opened: true }),
      ClickedDropdown: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    Flex(h, { maw: 200, pos: "relative", justify: "center", m: "auto" }).children(
      Button(h, { onPress: Msg.ClickedOpen() }).children("Open dropdown"),
      Transition(h, {
        props: { mounted: model.opened, transition: "pop", enterDelay: 500, exitDelay: 300 },
        view: (transition) =>
          transition.shouldRender
            ? Paper(h, {
              shadow: "md",
              p: "xl",
              h: 120,
              pos: "absolute",
              inset: 0,
              bottom: "auto",
              style: { ...transition.styles, zIndex: "1" }
            })
              .on("click", Msg.ClickedDropdown())
              .children("Click here to close")
            : h.text("")
      })
    )
})
