import type { Html } from "@effect/ui/html"
import { ProgressLabel, ProgressRoot, ProgressSection } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  ProgressRoot(h, { size: "xl" }).children(
    ProgressSection(h, { value: 35, color: "cyan" }).children(ProgressLabel(h).children("Documents")),
    ProgressSection(h, { value: 28, color: "pink" }).children(ProgressLabel(h).children("Photos")),
    ProgressSection(h, { value: 15, color: "orange" }).children(ProgressLabel(h).children("Other"))
  )
