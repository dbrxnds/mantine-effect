import type { Html } from "@effect/ui/html"
import { AspectRatio } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  AspectRatio(h, { ratio: 16 / 9 }).children(
    h.iframe
      .attr("src", "https://www.youtube.com/embed/mzJ4vCjSt28")
      .attr("title", "YouTube video player")
      .attr("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture")
      .attr("allowfullscreen", "")
      .style({ border: "0" })
  )
