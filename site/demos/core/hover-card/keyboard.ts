import type { Html } from "@effect/ui/html"
import { Button, Group, HoverCard, HoverCardDropdown, HoverCardTarget, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Button(h, { variant: "default" }).children("Press Tab to move focus"),
    HoverCard(h, {
      width: 280,
      shadow: "md",
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("Hover or focus me"),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children(
            "The dropdown is opened when the target is hovered or focused with the keyboard. Press Escape to close it."
          )
        )
      ]
    })
  )
