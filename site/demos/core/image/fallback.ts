import type { Html } from "@effect/ui/html"
import { Image } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Image(h, {
    radius: "md",
    src: undefined,
    h: 200,
    fallbackSrc: "https://placehold.co/600x400?text=Placeholder"
  })
