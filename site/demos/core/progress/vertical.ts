import type { Html } from "@effect/ui/html"
import { Group, Progress, ProgressLabel, ProgressRoot, ProgressSection } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  // The parts take the root's options as `root`, as Mantine's read `autoContrast` from context.
  const root = { autoContrast: true }
  return Group(h).children(
    Progress(h, { value: 80, orientation: "vertical", h: 200 }),
    Progress(h, { value: 60, color: "orange", size: "xl", orientation: "vertical", h: 200, animated: true }),
    ProgressRoot(h, { size: "xl", orientation: "vertical", h: 200, ...root }).children(
      ProgressSection(h, { root, value: 40, color: "lime.4" }).children(ProgressLabel(h, { root }).children("Documents")),
      ProgressSection(h, { root, value: 20, color: "yellow.4" }).children(ProgressLabel(h, { root }).children("Apps")),
      ProgressSection(h, { root, value: 20, color: "cyan.7" }).children(ProgressLabel(h, { root }).children("Other"))
    )
  )
}

export const meta = { centered: true }
