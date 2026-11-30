import type { Html } from "@effect/ui/html"
import { AngleSlider } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => AngleSlider(h, { "aria-label": "Angle slider", disabled: true })

export const meta = { centered: true }
