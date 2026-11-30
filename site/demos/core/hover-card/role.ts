import type { Html } from "@effect/ui/html"
import { Group, HoverCard, HoverCardDropdown, HoverCardTarget, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    HoverCard(h, {
      width: 280,
      shadow: "md",
      role: "tooltip",
      children: (hoverCard) => [
        HoverCardTarget(
          hoverCard,
          Text(h, { td: "underline dotted", w: "fit-content" }).attr("tabindex", "0").children("Hydration")
        ),
        HoverCardDropdown(hoverCard).children(
          Text(h, { size: "sm" }).children(
            "Attaching React event handlers to the HTML that was rendered on the server"
          )
        )
      ]
    })
  )
