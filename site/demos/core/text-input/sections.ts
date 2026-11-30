import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"
import { AtIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  const icon = AtIcon(h, { size: 16 })
  return h.div.children(
    TextInput(h, {
      id: "email-left-section",
      leftSectionPointerEvents: "none",
      leftSection: icon,
      label: "Your email",
      placeholder: "Your email"
    }),
    TextInput(h, {
      id: "email-right-section",
      mt: "md",
      rightSectionPointerEvents: "none",
      rightSection: icon,
      label: "Your email",
      placeholder: "Your email"
    })
  )
}

export const meta = { centered: true, maxWidth: 340 }
