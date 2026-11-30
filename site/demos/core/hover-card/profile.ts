import type { Html } from "@effect/ui/html"
import { Anchor, Avatar, Group, HoverCard, HoverCardDropdown, HoverCardTarget, Stack, Text } from "mantine-effect"

const avatar = "https://avatars.githubusercontent.com/u/79146003?s=200&v=4"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    HoverCard(h, {
      width: 320,
      shadow: "md",
      withArrow: true,
      openDelay: 200,
      closeDelay: 400,
      children: (hoverCard) => [
        Avatar(h, { src: avatar, radius: "xl", renderRoot: (root) => HoverCardTarget(hoverCard, root) }),
        HoverCardDropdown(hoverCard).children(
          Group(h).children(
            Avatar(h, { src: avatar, radius: "xl" }),
            Stack(h, { gap: 5 }).children(
              Text(h, { size: "sm", fw: 700, style: { lineHeight: "1" } }).children("Mantine"),
              Anchor(h, { href: "https://x.com/mantinedev", c: "dimmed", size: "xs", style: { lineHeight: "1" } })
                .children("@mantinedev")
            )
          ),
          Text(h, { size: "sm", mt: "md" }).children(
            "Customizable React components and hooks library with focus on usability, accessibility and developer experience"
          ),
          Group(h, { mt: "md", gap: "xl" }).children(
            Text(h, { size: "sm" }).children(h.b.children("0"), " Following"),
            Text(h, { size: "sm" }).children(h.b.children("1,174"), " Followers")
          )
        )
      ]
    })
  )
