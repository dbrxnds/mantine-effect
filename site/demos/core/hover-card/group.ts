import type { Html } from "@effect/ui/html"
import { Button, Group, HoverCard, HoverCardDropdown, HoverCardGroup, HoverCardTarget, Text } from "mantine-effect"

const card = <Msg>(h: Html.H<Msg>, key: string, label: string) =>
  HoverCard(h, {
    key,
    shadow: "md",
    children: (hoverCard) => [
      Button(h, { renderRoot: (root) => HoverCardTarget(hoverCard, root) }).children(label),
      HoverCardDropdown(hoverCard).children(Text(h, { size: "sm" }).children(`${label} hover card content`))
    ]
  })

export const view = <Msg>(h: Html.H<Msg>) =>
  HoverCardGroup(h, {
    openDelay: 500,
    closeDelay: 100,
    children: Group(h, { justify: "center" }).children(
      card(h, "first", "First"),
      card(h, "second", "Second"),
      card(h, "third", "Third")
    )
  })
