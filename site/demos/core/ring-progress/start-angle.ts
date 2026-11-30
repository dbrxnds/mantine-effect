import type { Html } from "@effect/ui/html"
import { Group, RingProgress, Stack, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  const sections = [{ value: 40, color: "cyan" }]

  return Group(h, { justify: "center" }).children(
    Stack(h, { align: "center", gap: "xs" }).children(
      RingProgress(h, { sections, startAngle: 0 }),
      Text(h, { size: "sm" }).children("0° (right)")
    ),
    Stack(h, { align: "center", gap: "xs" }).children(
      RingProgress(h, { sections, startAngle: 90 }),
      Text(h, { size: "sm" }).children("90° (bottom)")
    ),
    Stack(h, { align: "center", gap: "xs" }).children(
      RingProgress(h, { sections, startAngle: 180 }),
      Text(h, { size: "sm" }).children("180° (left)")
    ),
    Stack(h, { align: "center", gap: "xs" }).children(
      RingProgress(h, { sections, startAngle: 270 }),
      Text(h, { size: "sm" }).children("270° (top)")
    )
  )
}
