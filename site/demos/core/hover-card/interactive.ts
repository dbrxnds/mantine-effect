import type { Html } from "@effect/ui/html"
import { Anchor, Button, Group, HoverCard, HoverCardDropdown, HoverCardTarget, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    HoverCard(h, {
      key: "interactive",
      width: 280,
      shadow: "md",
      interactive: true,
      position: "bottom-end",
      offset: 40,
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("Interactive"),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children(
            "Move the pointer diagonally to the ",
            Anchor(h, { href: "https://mantine.dev", target: "_blank" }).children("link"),
            " – the dropdown stays open"
          )
        )
      ]
    }),
    HoverCard(h, {
      key: "not-interactive",
      width: 280,
      shadow: "md",
      position: "bottom-end",
      offset: 40,
      children: (hoverCard) => [
        Button(h, { variant: "default", renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children(
          "Not interactive"
        ),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children("Moving the pointer outside of the target closes this dropdown")
        )
      ]
    })
  )
