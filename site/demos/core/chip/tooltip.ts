import type { Html } from "@effect/ui/html"
import { Box, Chip, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    // `target` names the chip's root by its `id`: Mantine's `refProp="rootRef"`.
    Tooltip(h, { label: "Chip tooltip", target: "chip-with-tooltip" }),
    Chip(h, { checked: true, wrapperProps: { id: "chip-with-tooltip" } }).children("Chip with tooltip")
  )

export const meta = { centered: true }
