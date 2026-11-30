import { createMantine, DEFAULT_THEME, parseThemeColor } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const isThemeColor = (color: string) => parseThemeColor({ theme: DEFAULT_THEME, color }).isThemeColor

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const { Button, Stack } = createMantine({ autoContrast: true, luminanceThreshold: props.luminanceThreshold })
    return Stack(h).children(
      ...Array.from({ length: 10 }, (_, index) =>
        Button(h, { color: isThemeColor(props.color) ? `${props.color}.${index}` : props.color }).children("Button"))
    )
  },
  code: (props) => `
import { createMantine } from "mantine-effect"

const { Button, Stack } = createMantine({
  autoContrast: true,
  luminanceThreshold: ${props.luminanceThreshold}
})

const view = (h) =>
  Stack(h).children(
    ...Array.from({ length: 10 }, (_, index) =>
      Button(h, { color: ${isThemeColor(props.color) ? `\`${props.color}.\${index}\`` : `"${props.color}"`} }).children("Button")
    )
  )
`,
  controls: [
    { type: "color", prop: "color", initialValue: "blue", libraryValue: null },
    { type: "number", prop: "luminanceThreshold", initialValue: 0.3, min: 0, max: 1, step: 0.01, libraryValue: null }
  ]
}

export const meta = { centered: true }
