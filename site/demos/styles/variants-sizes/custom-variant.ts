import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

const css = `
.custom-input[data-variant="underline"] {
  border-bottom: 2px solid;
  border-radius: 0;
  padding-left: 0;
  padding-right: 0;
  border-color: var(--mantine-color-gray-3);

  [data-mantine-color-scheme="dark"] & {
    border-color: var(--mantine-color-dark-3);
  }

  &:focus {
    border-color: var(--mantine-color-blue-filled);
  }
}
`

// It is better to add new variants in theme.components:
// this way you can use them anywhere in the app
const { Input } = createMantine({
  components: {
    Input: { classNames: { input: "custom-input" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Input(h, { variant: "underline", placeholder: "Underline input" }),
  Input(h, { variant: "filled", placeholder: "Filled input", mt: "md" })
]

export const meta = { maxWidth: 340 }
