import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Button(h, { color: "#C3FF36", c: "black" }).children("Button with color and c props")

export const meta = { centered: true }
