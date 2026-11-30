import type { Html } from "@effect/ui/html"
import { RingProgress } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  RingProgress(h, { sections: [{ value: 40, color: "yellow" }], rootColor: "red" })

export const meta = { centered: true }
