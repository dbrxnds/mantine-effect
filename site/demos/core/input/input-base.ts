import type { Html } from "@effect/ui/html"
import { InputBase } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InputBase(h, { label: "Your phone", component: "input", placeholder: "Your phone" }),
    InputBase(h, {
      label: "Custom native select",
      component: "select",
      mt: "md",
      children: [
        h.option.attr("value", "react").children("React"),
        h.option.attr("value", "react").children("Angular"),
        h.option.attr("value", "svelte").children("Svelte")
      ]
    })
  )

export const meta = { centered: true, maxWidth: 340 }
