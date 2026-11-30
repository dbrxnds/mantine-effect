import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => [
  TextInput(h, { size: "xs", hiddenFrom: "sm", label: "My input", placeholder: "My input" }),
  TextInput(h, { size: "xl", visibleFrom: "sm", label: "My input", placeholder: "My input" })
]
