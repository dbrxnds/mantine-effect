import type { Html } from "@effect/ui/html"
import { Badge, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Badge(h, { size: "xs", circle: true }).children("1"),
    Badge(h, { size: "sm", circle: true }).children("7"),
    Badge(h, { size: "md", circle: true }).children("9"),
    Badge(h, { size: "lg", circle: true }).children("3"),
    Badge(h, { size: "xl", circle: true }).children("8")
  )

export const meta = { centered: true }
