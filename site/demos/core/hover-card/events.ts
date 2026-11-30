import type { Html } from "@effect/ui/html"
import { Button, Group, HoverCard, HoverCardDropdown, HoverCardTarget, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    HoverCard(h, {
      key: "hover-only",
      width: 280,
      shadow: "md",
      events: { focus: false },
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("Hover only"),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children("Focusing the target does not open this dropdown")
        )
      ]
    }),
    HoverCard(h, {
      key: "touch",
      width: 280,
      shadow: "md",
      events: { touch: true },
      children: (hoverCard) => [
        Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children("Hover, focus and touch"),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children("This dropdown is also opened by a tap on touch devices")
        )
      ]
    })
  )
