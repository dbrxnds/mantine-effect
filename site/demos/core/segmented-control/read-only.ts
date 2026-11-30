import type { Html } from "@effect/ui/html"
import { SegmentedControl } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  SegmentedControl(h, { readOnly: true, value: "Angular", data: ["React", "Angular", "Vue"] })

export const meta = { centered: true }
