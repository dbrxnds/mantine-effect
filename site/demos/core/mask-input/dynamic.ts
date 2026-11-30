import type { Html } from "@effect/ui/html"
import { MaskInput } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  MaskInput(h, {
    label: "Credit card",
    placeholder: "____ ____ ____ ____",
    mask: "9999 9999 9999 9999",
    modify: (value) => {
      if (/^3[47]/.test(value)) {
        return { mask: "9999 999999 99999" }
      }
      return undefined
    }
  })

export const meta = { centered: true, maxWidth: 340 }
