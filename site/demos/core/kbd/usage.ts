import type { Html } from "@effect/ui/html"
import { Kbd } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.attr("dir", "ltr").children(Kbd(h).children("⌘"), " + ", Kbd(h).children("Shift"), " + ", Kbd(h).children("M"))
