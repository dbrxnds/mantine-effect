import type { Html } from "@effect/ui/html"
import { ActionIcon, Group, TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    TextInput(h, { placeholder: "sm size input", size: "sm" }),
    ActionIcon(h, { size: "input-sm", variant: "default", "aria-label": "ActionIcon the same size as inputs" })
      .children("SM")
  )

export const meta = { centered: true }
