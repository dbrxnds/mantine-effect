import type { Html } from "@effect/ui/html"
import { Avatar, Group } from "mantine-effect"
import { StarIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Avatar(h, { src: null, alt: "no image here" }),
    Avatar(h, { src: null, alt: "no image here", color: "indigo" }),
    Avatar(h, { src: null, alt: "no image here", color: "red" }).children("VR"),
    Avatar(h, { color: "blue", radius: "xl" }).children(StarIcon(h, { size: 20 }))
  )
