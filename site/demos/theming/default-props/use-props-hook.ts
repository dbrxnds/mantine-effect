import type { Html } from "@effect/ui/html"
import { createMantine, type ThemeProps, useProps, withTheme } from "mantine-effect"

interface CustomComponentOptions extends ThemeProps {
  readonly color?: string | undefined
}

const defaultProps = {
  color: "red"
} satisfies Partial<CustomComponentOptions>

const CustomComponent = <Msg>(h: Html.H<Msg>, options: CustomComponentOptions = {}) => {
  const { color } = useProps("CustomComponent", defaultProps, options)
  return h.div.style({ color })
}

const { theme } = createMantine({
  components: {
    CustomComponent: {
      defaultProps: { color: "green" }
    }
  }
})

// Binds the theme, as createMantine does for Mantine's components
const ThemedComponent = withTheme(CustomComponent, theme)

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    CustomComponent(h).children("Default color"),
    ThemedComponent(h).children("Theme color"),
    ThemedComponent(h, { color: "blue" }).children("Option color")
  )
