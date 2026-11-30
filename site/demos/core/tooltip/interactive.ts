import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    interactive: true,
    withArrow: true,
    multiline: true,
    w: 220,
    label:
      "This tooltip stays open while you move the pointer onto it, so you can read or select its full contents without it closing.",
    children: Button(h).children("Hover to read the tooltip")
  })

export const meta = { centered: true }
