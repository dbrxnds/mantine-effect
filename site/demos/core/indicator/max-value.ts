import type { Html } from "@effect/ui/html"
import { Avatar, Group, Indicator } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Indicator(h, { inline: true, label: 50, maxValue: 99 }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png" })
    ),
    Indicator(h, { inline: true, label: 100, maxValue: 99 }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-2.png" })
    ),
    Indicator(h, { inline: true, label: 1000, maxValue: 999 }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-3.png" })
    )
  )

export const meta = { centered: true }
