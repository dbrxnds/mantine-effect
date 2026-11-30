import type { Html } from "@effect/ui/html"
import { Avatar } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Avatar(h, {
    component: h.a.attr("href", "https://github.com/rtivital").attr("target", "_blank"),
    src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-7.png",
    alt: "it's me"
  })

export const meta = { centered: true }
