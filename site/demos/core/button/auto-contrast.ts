import type { Html } from "@effect/ui/html"
import { Button, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Button(h, { color: "lime.4" }).children("Default"),
    Button(h, { color: "lime.4", autoContrast: true }).children("Auto contrast")
  )

export const meta = { centered: true }
