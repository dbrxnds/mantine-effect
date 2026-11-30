import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

// Demo.module.css
const css = `
.demo-shared-styles-label {
  background-color: var(--mantine-color-blue-light);
}

.demo-shared-styles-input {
  border: 1px solid var(--mantine-color-violet-filled);
}
`

const { NativeSelect, TextInput } = createMantine({
  components: {
    Input: { classNames: { input: "demo-shared-styles-input" } },
    InputWrapper: { classNames: { label: "demo-shared-styles-label" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InlineStyles(h, css),
    TextInput(h, { label: "Text input", placeholder: "Text input" }),
    NativeSelect(h, { mt: "md", label: "Native select", data: ["React", "Angular", "Vue", "Svelte"] })
  )

export const meta = { centered: true, maxWidth: 340 }
