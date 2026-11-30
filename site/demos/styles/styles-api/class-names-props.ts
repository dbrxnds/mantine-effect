import type { Html } from "@effect/ui/html"
import { createMantine, cx, InlineStyles } from "mantine-effect"

const css = `
.label-required { color: var(--mantine-color-red-filled); }
.input-error { background-color: var(--mantine-color-red-light); }
`

const { TextInput } = createMantine({
  components: {
    TextInput: {
      classNames: (_theme, props) => ({
        label: cx(props.required && "label-required"),
        input: cx(props.error && "input-error")
      })
    }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  TextInput(h, { required: true, label: "Required input", placeholder: "Required input" }),
  TextInput(h, { error: true, label: "Input with error", placeholder: "Input with error", mt: "md" })
]

export const meta = { maxWidth: 340 }
