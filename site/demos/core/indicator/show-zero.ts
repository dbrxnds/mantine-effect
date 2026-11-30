import type { Html } from "@effect/ui/html"
import { Avatar, Group, Indicator } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Indicator(h, { inline: true, label: 0 }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png" })
    ),
    Indicator(h, { inline: true, label: 0, showZero: false }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-2.png" })
    )
  )

export const meta = { centered: true }
