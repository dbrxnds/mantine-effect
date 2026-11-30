import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    TextInput(h, { placeholder: "Success as boolean", label: "Success as boolean", success: true }),
    TextInput(h, {
      mt: "md",
      placeholder: "Success as react node",
      label: "Success as react node",
      success: "Username is available"
    })
  )

export const meta = { centered: true, maxWidth: 340 }
