import type { Html } from "@effect/ui/html"
import { RingProgress, Stack, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  const sections = [
    { value: 40, color: "cyan" },
    { value: 25, color: "orange" },
    { value: 15, color: "grape" }
  ]

  return Stack(h, { align: "center" }).children(
    h.div.children(
      Text(h, { size: "sm", ta: "center", mb: "xs" }).children("No gap (default)"),
      RingProgress(h, { sections })
    ),
    h.div.children(
      Text(h, { size: "sm", ta: "center", mb: "xs" }).children("5° gap"),
      RingProgress(h, { sections, sectionGap: 5 })
    ),
    h.div.children(
      Text(h, { size: "sm", ta: "center", mb: "xs" }).children("10° gap"),
      RingProgress(h, { sections, sectionGap: 10 })
    )
  )
}
