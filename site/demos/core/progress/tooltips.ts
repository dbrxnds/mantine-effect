import type { Html } from "@effect/ui/html"
import { ProgressLabel, ProgressRoot, ProgressSection, Tooltip } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  return ProgressRoot(h, { size: 40 }).children(
    Tooltip(h, {
      key: "documents",
      label: "Documents – 33Gb",
      children: ProgressSection(h, { value: 33, color: "cyan" }).children(
        ProgressLabel(h).children("Documents")
      )
    }),
    Tooltip(h, {
      key: "photos",
      label: "Photos – 28Gb",
      children: ProgressSection(h, { value: 28, color: "pink" }).children(
        ProgressLabel(h).children("Photos")
      )
    }),
    Tooltip(h, {
      key: "other",
      label: "Other – 15Gb",
      children: ProgressSection(h, { value: 15, color: "orange" }).children(
        ProgressLabel(h).children("Other")
      )
    })
  )
}
