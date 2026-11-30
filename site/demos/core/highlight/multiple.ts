import type { Html } from "@effect/ui/html"
import { Highlight } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Highlight(h, { highlight: ["this", "that"], children: "Highlight this and also that" })
