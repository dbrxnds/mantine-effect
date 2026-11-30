import type { Html } from "@effect/ui/html"
import { NavLink } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  NavLink(h, { color: "lime.4", variant: "filled", active: true, label: "Default" }),
  NavLink(h, { color: "lime.4", variant: "filled", active: true, autoContrast: true, label: "Auto contrast" })
]

export const meta = { centered: true, maxWidth: 300 }
