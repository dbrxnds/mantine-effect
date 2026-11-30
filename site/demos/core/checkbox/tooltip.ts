import type { Html } from "@effect/ui/html"
import { Box, Checkbox, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    // The tooltip shows for the input: `target` is its `id`.
    Tooltip(h, { key: "input", label: "Checkbox with tooltip", target: "tooltip-checkbox" }),
    Checkbox(h, { id: "tooltip-checkbox", label: "Tooltip on checkbox only" }),
    // The checkbox's root is the tooltip's target: Mantine's `refProp="rootRef"`.
    Tooltip(h, {
      key: "root",
      label: "Checkbox with tooltip",
      children: Checkbox(h, { label: "Tooltip the entire element", mt: "md" })
    })
  )

export const meta = { centered: true }
