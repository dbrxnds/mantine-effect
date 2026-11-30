import type { Html } from "@effect/ui/html"
import { Group, Toggle } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Toggle(h, { autoWidth: true }).children("Save"),
    Toggle(h, { autoWidth: true, active: true }).children("Active"),
    Toggle(h, { autoWidth: true, disabled: true }).children("Disabled")
  )

export const meta = { centered: true }
