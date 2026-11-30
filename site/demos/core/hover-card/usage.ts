import type { Html } from "@effect/ui/html"
import { Button, Group, HoverCard, HoverCardDropdown, HoverCardTarget, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    HoverCard(h, {
      width: 280,
      shadow: "md",
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("Hover to reveal the card"),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children(
            "Hover card is revealed when user hovers over target element, it will be hidden once mouse is not over both target and dropdown elements"
          )
        )
      ]
    })
  )
