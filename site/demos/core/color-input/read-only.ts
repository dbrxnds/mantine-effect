import type { Html } from "@effect/ui/html"
import { ColorInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => ColorInput(h, { readOnly: true, label: "Cannot modify value", value: "#F0FCFE" })

export const meta = { maxWidth: 340, centered: true }
