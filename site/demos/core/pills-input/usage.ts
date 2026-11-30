import type { Html } from "@effect/ui/html"
import { Pill, PillGroup, PillsInput, PillsInputField } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  PillsInput(h, {
    label: "PillsInput",
    children: (pillsInput) =>
      PillGroup(h).children(
        Pill(h).children("React"),
        Pill(h).children("Vue"),
        Pill(h).children("Svelte"),
        PillsInputField(h, { pillsInput, placeholder: "Enter tags" })
      )
  })

export const meta = { centered: true, maxWidth: 440 }
