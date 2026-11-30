import type { Html } from "@effect/ui/html"
import { Avatar, Indicator } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Indicator(h, { inline: true, size: 16, offset: 7, position: "bottom-end", color: "red", withBorder: true }).children(
    Avatar(h, {
      size: "lg",
      radius: "xl",
      src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-3.png"
    })
  )
