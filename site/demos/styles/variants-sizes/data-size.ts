import type { Html } from "@effect/ui/html"
import { createMantine, InlineStyles } from "mantine-effect"

const css = `
.sized-wrapper[data-size="xxl"] .sized-input {
  padding-left: 28px;
  padding-right: 28px;
  height: 68px;
  font-size: 28px;
}
.sized-wrapper[data-size="xxs"] .sized-input {
  padding-left: 10px;
  padding-right: 10px;
  height: 28px;
  font-size: 10px;
}
`

const { Input } = createMantine({
  components: {
    Input: { classNames: { wrapper: "sized-wrapper", input: "sized-input" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => [
  InlineStyles(h, css),
  Input(h, { placeholder: "Size XXL", size: "xxl" }),
  Input(h, { placeholder: "Size XXS", size: "xxs", mt: "md" })
]

export const meta = { maxWidth: 340 }
