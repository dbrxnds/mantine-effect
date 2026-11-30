import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

// With `data-disabled`, the Button cancels the link's clicks itself.
export const view = <Msg>(h: Html.H<Msg>) =>
  Button(h, { component: h.a.attr("href", "https://mantine.dev"), "data-disabled": true }).children("Disabled link")

export const meta = { centered: true }
