import type { Html } from "@effect/ui/html"
import { createMantine } from "mantine-effect"

const { NativeSelect, NumberInput, TextInput } = createMantine({
  components: {
    Input: { defaultProps: { size: "md", radius: "md" } },
    InputWrapper: { defaultProps: { withAsterisk: true } },
    NumberInput: { defaultProps: { size: "lg" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    TextInput(h, { label: "Text input", placeholder: "Inherits size and radius from Input" }),
    NativeSelect(h, { mt: "md", label: "Native select", data: ["React", "Angular", "Vue", "Svelte"] }),
    NumberInput(h, { mt: "md", label: "Number input", placeholder: "Overrides shared size with lg" })
  )

export const meta = { centered: true, maxWidth: 340 }
