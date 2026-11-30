import type { Html } from "@effect/ui/html"
import { Input, InputPlaceholder } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Input(h, {
    component: "button",
    pointer: true,
    children: InputPlaceholder(h).children("Placeholder content")
  })

export const meta = { centered: true, maxWidth: 340 }
