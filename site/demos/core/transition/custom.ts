import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Dismissal } from "@effect/ui-kit"
import { Schema } from "effect"
import { Box, Button, Paper, Transition } from "mantine-effect"

const scaleY = {
  in: { opacity: 1, transform: "scaleY(1)" },
  out: { opacity: 0, transform: "scaleY(0)" },
  common: { transformOrigin: "top" },
  transitionProperty: "transform, opacity"
}

const Msg = UiSchema.TaggedEnum({ ClickedOpen: {}, PressedOutside: {} })

export const Demo = Html.component({
  name: "TransitionCustomDemo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: ($, message) =>
    Msg.match(message, {
      ClickedOpen: () => $.evolve({ opened: true }),
      PressedOutside: () => $.evolve({ opened: false })
    }),
  view: (h, model) =>
    Box(h, {
      maw: 200,
      pos: "relative",
      style: { display: "flex", justifyContent: "center", margin: "auto" }
    }).children(
      Button(h, { onPress: Msg.ClickedOpen() }).children("Open dropdown"),
      Transition(h, {
        props: { mounted: model.opened, transition: scaleY, duration: 200, timingFunction: "ease", keepMounted: true },
        view: (transition) => {
          const paper = Paper(h, {
            shadow: "md",
            p: "xl",
            h: 120,
            pos: "absolute",
            top: 0,
            left: 0,
            right: 0,
            style: { ...transition.styles, zIndex: "1" }
          })
          // Mantine's `useClickOutside`: the kit's dismissal layer reports a press outside the dropdown.
          return (model.opened
            ? paper.onMount(
              Dismissal.TrackDismissal({ reasons: ["outside-press"] }).pipe(Mount.map(() => Msg.PressedOutside()))
            )
            : paper).children("Dropdown")
        }
      })
    )
})
