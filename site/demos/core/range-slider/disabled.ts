import type { Html } from "@effect/ui/html"
import { RangeSlider } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => RangeSlider(h, { value: [20, 60], disabled: true })

export const meta = { centered: true, maxWidth: 340 }
