import type { Html } from "@effect/ui/html"
import { SemiCircleProgress } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  SemiCircleProgress(h, { value: 30, emptySegmentColor: "var(--mantine-color-dimmed)" })

export const meta = { centered: true }
