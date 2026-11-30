import type { Html } from "@effect/ui/html"
import { createMantine } from "mantine-effect"

const { NativeSelect, TextInput } = createMantine({
  components: {
    Input: { defaultProps: { variant: "filled" } },
    InputWrapper: { defaultProps: { inputWrapperOrder: ["label", "input", "description", "error"] } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    TextInput(h, {
      label: "Text input",
      placeholder: "Text input",
      description: "Description below the input"
    }),
    NativeSelect(h, {
      mt: "md",
      label: "Native select",
      data: ["React", "Angular", "Vue", "Svelte"],
      description: "Description below the input"
    })
  )

export const meta = { centered: true, maxWidth: 340 }
