import type { Html } from "@effect/ui/html"
import { Button } from "mantine-effect"

const gradient =
  "linear-gradient(45deg, var(--mantine-color-pink-filled) 0%, var(--mantine-color-orange-filled) 50%, var(--mantine-color-yellow-filled) 100%)"

export const view = <Msg>(h: Html.H<Msg>) =>
  Button(h, {
    styles: {
      root: {
        padding: "2px",
        border: "0",
        backgroundImage: gradient
      },

      inner: {
        background: "var(--mantine-color-body)",
        color: "var(--mantine-color-text)",
        borderRadius: "calc(var(--button-radius) - 2px)",
        paddingLeft: "var(--mantine-spacing-md)",
        paddingRight: "var(--mantine-spacing-md)"
      },

      label: {
        backgroundImage: gradient,
        webkitBackgroundClip: "text",
        webkitTextFillColor: "transparent"
      }
    }
  }).children("Gradient button")

export const meta = { centered: true }
