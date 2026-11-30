import type { Html } from "@effect/ui/html"
import { ActionIcon, Tooltip } from "mantine-effect"
import { HeartIcon } from "#icons"

// With `data-disabled`, the ActionIcon cancels its clicks itself.
export const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, {
    label: "Tooltip for disabled button",
    children: ActionIcon(h, { "aria-label": "Hover to see tooltip", size: "xl", "data-disabled": true }).children(
      HeartIcon(h)
    )
  })

export const meta = { centered: true }
