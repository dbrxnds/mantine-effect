import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  Button(h, { color: "cyan", lightHidden: true }).children("Visible in dark color scheme only"),
  Button(h, { color: "pink", darkHidden: true }).children("Visible in light color scheme only")
]

export const meta = { centered: true }
