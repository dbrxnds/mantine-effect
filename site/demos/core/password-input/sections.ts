import type { Html } from "@effect/ui/html"
import { PasswordInput } from "mantine-effect"
import { LockIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  const icon = LockIcon(h, { size: 18 })
  return h.div.children(
    PasswordInput(h, {
      leftSection: icon,
      leftSectionPointerEvents: "none",
      label: "With left section",
      placeholder: "With left section"
    }),
    PasswordInput(h, {
      rightSection: icon,
      label: "With right section",
      placeholder: "With right section",
      rightSectionPointerEvents: "none",
      mt: "md"
    })
  )
}

export const meta = { centered: true, maxWidth: 340 }
