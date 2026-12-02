import { createMantine, type MantineColorShade, MantineStyles, themeCss } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

// mantine.dev scopes this demo's theme to its root with `cssVariablesSelector`, so
// the rest of the page keeps its shade. The demo does the same: the theme's
// variables are written for `#primary-shade-demo-root`, under the page's color scheme.
const ROOT = "primary-shade-demo-root"

const scopedCss = (shade: MantineColorShade) =>
  themeCss(createMantine({ primaryShade: shade }).theme, { cssVariablesSelector: `#${ROOT}` })
    .replace(/#primary-shade-demo-root(\[data-mantine-color-scheme="\w+"\])/g, `$1 #${ROOT}`)

export const configurator: ConfiguratorDemo = {
  render: (h, props) => {
    const shade = props.primaryShade as MantineColorShade
    const { Button, Group } = createMantine({ primaryShade: shade })
    return h.div.attr("id", ROOT).children(
      MantineStyles(h, scopedCss(shade)),
      Group(h).children(
        Button(h).children("Filled"),
        Button(h, { variant: "light" }).children("Light"),
        Button(h, { variant: "outline" }).children("Outline")
      )
    )
  },
  code: (props) => `
import { createMantine } from "mantine-effect"

const mantine = createMantine({ primaryShade: ${props.primaryShade} })
const { Button, Group } = mantine

// Once, near the root: MantineStyles(h, mantine.css)
const view = (h) =>
  Group(h).children(
    Button(h).children("Filled"),
    Button(h, { variant: "light" }).children("Light"),
    Button(h, { variant: "outline" }).children("Outline")
  )
`,
  controls: [{ type: "number", prop: "primaryShade", initialValue: 6, libraryValue: null, min: 0, max: 9 }]
}

export const meta = { centered: true }
