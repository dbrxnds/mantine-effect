import type { Html } from "@effect/ui/html"
import { RingProgress, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  RingProgress(h, {
    size: 170,
    thickness: 16,
    label: Text(h, { size: "xs", ta: "center", px: "xs", style: { pointerEvents: "none" } }).children(
      "Hover sections to see tooltips"
    ),
    sections: [
      { value: 40, color: "cyan", tooltip: "Documents – 40 Gb" },
      { value: 25, color: "orange", tooltip: "Apps – 25 Gb" },
      { value: 15, color: "grape", tooltip: "Other – 15 Gb" }
    ]
  })

export const meta = { centered: true }
