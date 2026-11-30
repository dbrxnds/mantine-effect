import type { Html } from "@effect/ui/html"
import { Chip } from "mantine-effect"
import { XIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Chip(h, { icon: XIcon(h, { size: 16 }), color: "red", variant: "filled", checked: true }).children("Forbidden")

export const meta = { centered: true }
