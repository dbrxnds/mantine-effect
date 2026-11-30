import type { Html } from "@effect/ui/html"
import { Input } from "mantine-effect"
import { CaretDownIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    Input(h, { component: "button", pointer: true, children: "Button input" }),
    Input(h, {
      component: "select",
      rightSection: CaretDownIcon(h, { size: 14 }),
      pointer: true,
      mt: "md",
      children: [
        h.option.attr("value", "1").children("1"),
        h.option.attr("value", "2").children("2")
      ]
    })
  )
