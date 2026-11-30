import type { Html } from "@effect/ui/html"
import { Switch, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, { label: "Switch tooltip", children: Switch(h, { label: "Switch with tooltip" }) })

export const meta = { centered: true }
