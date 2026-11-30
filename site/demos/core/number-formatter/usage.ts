import type { Html } from "@effect/ui/html"
import { NumberFormatter } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => NumberFormatter(h, { prefix: "$ ", value: 1000000, thousandSeparator: true })

export const meta = { centered: true }
