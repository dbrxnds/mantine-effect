import type { Html } from "@effect/ui/html"
import { Button, Fieldset, Group, TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Fieldset(h, { legend: "Personal information", disabled: true }).children(
    TextInput(h, { label: "Your name", placeholder: "Your name" }),
    TextInput(h, { label: "Email", placeholder: "Email", mt: "md" }),
    Group(h, { justify: "flex-end", mt: "md" }).children(Button(h).children("Submit"))
  )

export const meta = { centered: true, maxWidth: 500 }
