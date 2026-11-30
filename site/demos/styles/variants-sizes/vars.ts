import type { Html } from "@effect/ui/html"
import { Button, type ButtonOptions, Group, type MantineTheme } from "mantine-effect"

const varsResolver = (_theme: MantineTheme, props: ButtonOptions<unknown>) => {
  if (props.size === "xxl") {
    return { root: { "--button-height": "60px", "--button-padding-x": "30px", "--button-fz": "24px" } }
  }

  if (props.size === "xxs") {
    return { root: { "--button-height": "24px", "--button-padding-x": "10px", "--button-fz": "10px" } }
  }

  return { root: {} }
}

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Button(h, { vars: varsResolver, size: "xxl" }).children("XXL Button"),
    Button(h, { vars: varsResolver, size: "xxs" }).children("XXS Button")
  )

export const meta = { centered: true }
