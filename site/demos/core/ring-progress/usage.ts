import type { Html } from "@effect/ui/html"
import { RingProgress, Text } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  RingProgress(h, {
    label: Text(h, { size: "xs", ta: "center" }).children("Application data usage"),
    sections: [
      { value: 40, color: "cyan" },
      { value: 15, color: "orange" },
      { value: 15, color: "grape" }
    ]
  })

export const meta = { centered: true }
