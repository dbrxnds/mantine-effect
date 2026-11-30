import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  NativeSelect(h, { disabled: true, data: ["React", "Angular"], label: "Disabled NativeSelect" })

export const meta = { centered: true, maxWidth: 340 }
