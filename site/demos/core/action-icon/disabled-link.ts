import type { Html } from "@effect/ui/html"
import { ActionIcon } from "mantine-effect"
import { ArrowSquareOutIcon } from "#icons"

// With `data-disabled`, the ActionIcon cancels the link's clicks itself.
export const view = <Msg>(h: Html.H<Msg>) =>
  ActionIcon(h, {
    component: h.a.attr("href", "https://mantine.dev"),
    "data-disabled": true,
    size: "xl",
    "aria-label": "Open in a new tab"
  }).children(ArrowSquareOutIcon(h))

export const meta = { centered: true }
