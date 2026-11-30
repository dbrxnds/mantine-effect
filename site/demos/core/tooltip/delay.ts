import type { Html } from "@effect/ui/html"
import { Button, Group, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Tooltip(h, {
      key: "open",
      label: "Opened after 500ms",
      openDelay: 500,
      children: Button(h).children("Delay open - 500ms")
    }),
    Tooltip(h, {
      key: "close",
      label: "Closes after 500ms",
      closeDelay: 500,
      children: Button(h).children("Delay close - 500ms")
    })
  )
