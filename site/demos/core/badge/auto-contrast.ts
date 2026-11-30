import type { Html } from "@effect/ui/html"
import { Badge, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Badge(h, { size: "lg", color: "lime.4" }).children("Default"),
    Badge(h, { autoContrast: true, size: "lg", color: "lime.4" }).children("Auto contrast")
  )

export const meta = { centered: true }
