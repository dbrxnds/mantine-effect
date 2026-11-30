import type { Html } from "@effect/ui/html"
import { NumberFormatter } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => NumberFormatter(h, { value: 5 / 3, decimalScale: 2 })

export const meta = { centered: true }
