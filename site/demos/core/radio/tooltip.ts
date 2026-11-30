import type { Html } from "@effect/ui/html"
import { Box, Radio, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    // The tooltip shows for the input: `target` is its `id`.
    Tooltip(h, { key: "input", label: "Radio with tooltip", target: "tooltip-radio" }),
    Radio(h, { id: "tooltip-radio", label: "Tooltip on radio only" }),
    // The radio's root is the tooltip's target: Mantine's `refProp="rootRef"`.
    Tooltip(h, {
      key: "root",
      label: "Radio with tooltip",
      children: Radio(h, { label: "Tooltip the entire element", mt: "md" })
    })
  )

export const meta = { centered: true }
