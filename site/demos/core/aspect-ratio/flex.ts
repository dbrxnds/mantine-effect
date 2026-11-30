import type { Html } from "@effect/ui/html"
import { AspectRatio, Image } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.style({ display: "flex" }).children(
    AspectRatio(h, { ratio: 1, flex: "0 0 100px" }).children(
      Image(h, {
        src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/avatars/avatar-6.png",
        alt: "Avatar"
      })
    )
  )
