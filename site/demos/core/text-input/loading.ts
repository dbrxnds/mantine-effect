import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => TextInput(h, { placeholder: "Your email", loading: true })

export const meta = { centered: true, maxWidth: 340 }
