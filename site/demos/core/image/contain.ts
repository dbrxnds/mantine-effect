import type { Html } from "@effect/ui/html"
import { Image } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Image(h, {
    radius: "md",
    h: 200,
    w: "auto",
    fit: "contain",
    src: "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-9.png"
  })

export const meta = { centered: true }
