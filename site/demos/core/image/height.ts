import type { Html } from "@effect/ui/html"
import { Image } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Image(h, {
    radius: "md",
    h: 200,
    src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-10.png"
  })
