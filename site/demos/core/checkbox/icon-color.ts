import type { Html } from "@effect/ui/html"
import { Checkbox } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Checkbox(h, { checked: true, color: "lime.4", iconColor: "dark.8", size: "md", label: "Bright lime checkbox" })

export const meta = { centered: true }
