import type { Html } from "@effect/ui/html"
import { AspectRatio } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  AspectRatio(h, { ratio: 1080 / 720, maw: 300, mx: "auto" }).children(
    h.img
      .attr("src", "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-5.png")
      .attr("alt", "Panda")
  )
