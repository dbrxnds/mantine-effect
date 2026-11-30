import type { Html } from "@effect/ui/html"
import { SemiCircleProgress } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    SemiCircleProgress(h, { value: 30, label: "Bottom", mb: "xl" }),
    SemiCircleProgress(h, { value: 30, label: "Center", labelPosition: "center" })
  )

export const meta = { centered: true }
