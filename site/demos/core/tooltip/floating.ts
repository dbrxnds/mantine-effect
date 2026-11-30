import type { Html } from "@effect/ui/html"
import { Box, TooltipFloating } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  TooltipFloating(h, {
    label: "Floating tooltip",
    children: Box(h, { p: "xl", bg: "var(--mantine-color-blue-light)", style: { cursor: "default" } }).children(
      "Hover over the box to see tooltip"
    )
  })

export const meta = { centered: true }
