import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    NativeSelect(h, { error: true, label: "Boolean error", data: ["React", "Angular"] }),
    NativeSelect(h, { error: "Error message", label: "React node error", data: ["React", "Angular"], mt: "md" })
  )

export const meta = { centered: true, maxWidth: 340 }
