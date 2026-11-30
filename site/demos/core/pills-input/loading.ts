import type { Html } from "@effect/ui/html"
import { Pill, PillGroup, PillsInput, PillsInputField } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  PillsInput(h, {
    label: "Enter items",
    loading: true,
    children: (pillsInput) =>
      PillGroup(h).children(
        Pill(h).children("React"),
        Pill(h).children("Vue"),
        PillsInputField(h, { pillsInput, placeholder: "Enter value" })
      )
  })

export const meta = { centered: true, maxWidth: 340 }
