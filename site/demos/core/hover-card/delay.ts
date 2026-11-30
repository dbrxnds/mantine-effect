import type { Html } from "@effect/ui/html"
import { Button, Group, HoverCard, HoverCardDropdown, HoverCardTarget, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    HoverCard(h, {
      key: "open-delay",
      shadow: "md",
      openDelay: 1000,
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("1000ms open delay"),
        HoverCardDropdown(hoverCard).children(Text(h, { size: "sm" }).children("Opened with 1000ms delay"))
      ]
    }),
    HoverCard(h, {
      key: "close-delay",
      shadow: "md",
      closeDelay: 1000,
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("1000ms close delay"),
        HoverCardDropdown(hoverCard).children(Text(h, { size: "sm" }).children("Will close with 1000ms delay"))
      ]
    })
  )
