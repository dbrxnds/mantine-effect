import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    multiline: true,
    w: 220,
    withArrow: true,
    transitionProps: { duration: 200 },
    label:
      "Use this button to save this information in your profile, after that you will be able to access it any time and share it via email.",
    children: Button(h).children("Multiline tooltip")
  })

export const meta = { centered: true }
