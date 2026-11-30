import type { Html } from "@effect/ui/html"
import { Highlight } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Highlight(h, {
    component: "a",
    highlight: "mantine",
    fw: 500,
    c: "var(--mantine-color-anchor)",
    children: "Mantine website"
  })
    .attr("href", "https://mantine.dev")
    .attr("target", "_blank")

export const meta = { centered: true }
