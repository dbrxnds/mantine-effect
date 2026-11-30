import type { Html } from "@effect/ui/html"
import { Slider } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Slider(h, { value: 60, disabled: true })

export const meta = { centered: true, maxWidth: 340 }
