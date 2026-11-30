import type { Html } from "@effect/ui/html"
import { Avatar, Indicator } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Indicator(h, { inline: true, processing: true, color: "red", size: 12 }).children(
    Avatar(h, {
      size: "lg",
      radius: "sm",
      src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-4.png"
    })
  )

export const meta = { centered: true }
