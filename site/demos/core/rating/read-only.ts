import type { Html } from "@effect/ui/html"
import { Rating } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Rating(h, { value: 3.5, fractions: 2, readOnly: true })

export const meta = { centered: true }
