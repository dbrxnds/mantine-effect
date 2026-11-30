import type { Html } from "@effect/ui/html"
import { Button, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Tooltip(h, { label: "Tooltip", children: Button(h).children("Button with tooltip") })

export const meta = { centered: true }
