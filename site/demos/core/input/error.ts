import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"
import { WarningCircleIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    TextInput(h, { placeholder: "Error as boolean", label: "Error as boolean", error: true }),
    TextInput(h, {
      mt: "md",
      placeholder: "Error as react node",
      label: "Error as react node",
      error: "Something went wrong"
    }),
    TextInput(h, {
      mt: "md",
      placeholder: "Without error styles on input",
      label: "Without error styles on input",
      error: "Something went wrong",
      withErrorStyles: false,
      rightSectionPointerEvents: "none",
      rightSection: WarningCircleIcon(h, { size: 20, color: "var(--mantine-color-error)" })
    })
  )

export const meta = { centered: true, maxWidth: 340 }
