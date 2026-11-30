import type { Html } from "@effect/ui/html"
import { TextInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    TextInput(h, {
      id: "custom-layout-1",
      label: "Custom layout",
      placeholder: "Custom layout",
      description: "Description below the input",
      inputWrapperOrder: ["label", "error", "input", "description"]
    }),
    TextInput(h, {
      id: "custom-layout-2",
      mt: "md",
      label: "Custom layout",
      placeholder: "Custom layout",
      description: "Error and description are",
      error: "both below the input",
      inputWrapperOrder: ["label", "input", "description", "error"]
    })
  )

export const meta = { centered: true, maxWidth: 340 }
