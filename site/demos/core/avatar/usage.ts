import type { Html } from "@effect/ui/html"
import { Avatar, Group } from "mantine-effect"
import { StarIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Avatar(h, {
      src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-7.png",
      alt: "it's me"
    }),
    Avatar(h, { radius: "xl" }),
    Avatar(h, { color: "cyan", radius: "xl" }).children("MK"),
    Avatar(h, { color: "blue", radius: "sm" }).children(StarIcon(h, { size: 20 }))
  )
