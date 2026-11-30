import type { Html } from "@effect/ui/html"
import { Avatar, AvatarGroup } from "mantine-effect"

const avatars = [
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-7.png",
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-8.png",
  "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-9.png"
]

export const view = <Msg>(h: Html.H<Msg>) =>
  AvatarGroup(h).children(
    Avatar(h, { src: avatars[0], withinGroup: true }),
    Avatar(h, { src: avatars[1], withinGroup: true }),
    Avatar(h, { src: avatars[2], withinGroup: true }),
    Avatar(h, { withinGroup: true }).children("+5")
  )

export const meta = { centered: true }
