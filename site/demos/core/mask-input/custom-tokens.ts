import type { Html } from "@effect/ui/html"
import { MaskInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  MaskInput(h, { label: "Hex color", placeholder: "#______", mask: "\\#hhhhhh", tokens: { h: /[0-9a-fA-F]/ } })

export const meta = { centered: true, maxWidth: 340 }
