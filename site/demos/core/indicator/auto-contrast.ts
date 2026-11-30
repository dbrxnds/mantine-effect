import type { Html } from "@effect/ui/html"
import { Avatar, Group, Indicator } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Indicator(h, { inline: true, label: "99", color: "lime.4" }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-1.png" })
    ),
    Indicator(h, { inline: true, label: "99", color: "lime.4", autoContrast: true }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-2.png" })
    ),
    Indicator(h, { inline: true, label: "99", color: "cyan.9" }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-3.png" })
    ),
    Indicator(h, { inline: true, label: "99", color: "cyan.9", autoContrast: true }).children(
      Avatar(h, { size: "lg", radius: "xl", src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-4.png" })
    )
  )

export const meta = { centered: true }
