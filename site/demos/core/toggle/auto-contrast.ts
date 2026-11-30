import type { Html } from "@effect/ui/html"
import { Group, Toggle } from "mantine-effect"
import { TextBBoldIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Toggle(h, { active: true, variant: "filled", color: "lime.4", "aria-label": "Without autoContrast" }).children(
      TextBBoldIcon(h, { size: "100%" })
    ),
    Toggle(h, {
      autoContrast: true,
      active: true,
      variant: "filled",
      color: "lime.4",
      "aria-label": "With autoContrast"
    }).children(TextBBoldIcon(h, { size: "100%" }))
  )

export const meta = { centered: true }
