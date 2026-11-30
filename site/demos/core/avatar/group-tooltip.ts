import type { Html } from "@effect/ui/html"
import { Avatar, AvatarGroup, Tooltip, TooltipGroup } from "mantine-effect"

const avatars = [
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-7.png",
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-8.png",
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-9.png"
]

// A Tooltip's target is an element builder, so each avatar sits in a plain flex item
const Target = <Msg>(h: Html.H<Msg>) => h.div.style({ display: "flex" })

export const view = <Msg>(h: Html.H<Msg>) =>
  TooltipGroup(h, {
    openDelay: 300,
    closeDelay: 100,
    children: AvatarGroup(h, { spacing: "sm" }).children(
      Tooltip(h, {
        key: "salazar",
        label: "Salazar Troop",
        withArrow: true,
        children: Target(h).children(Avatar(h, { src: avatars[0], radius: "xl", withinGroup: true }))
      }),
      Tooltip(h, {
        key: "bandit",
        label: "Bandit Crimes",
        withArrow: true,
        children: Target(h).children(Avatar(h, { src: avatars[1], radius: "xl", withinGroup: true }))
      }),
      Tooltip(h, {
        key: "jane",
        label: "Jane Rata",
        withArrow: true,
        children: Target(h).children(Avatar(h, { src: avatars[2], radius: "xl", withinGroup: true }))
      }),
      Tooltip(h, {
        key: "more",
        withArrow: true,
        label: [h.div.children("John Outcast"), h.div.children("Levi Capitan")],
        children: Target(h).children(Avatar(h, { radius: "xl", withinGroup: true }).children("+2"))
      })
    )
  })

export const meta = { centered: true }
