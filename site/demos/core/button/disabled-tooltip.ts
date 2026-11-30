import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

// With `data-disabled`, the Button cancels its clicks itself.
export const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    label: "Tooltip for disabled button",
    children: Button(h, { "data-disabled": true }).children("Disabled button with tooltip")
  })

export const meta = { centered: true }
