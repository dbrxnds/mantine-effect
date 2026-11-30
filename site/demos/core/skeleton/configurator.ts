import { Skeleton } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    h.div.children(
      Skeleton(h, { height: 50, circle: true, mb: "xl", ...props }),
      Skeleton(h, { height: 8, radius: "xl", ...props }),
      Skeleton(h, { height: 8, mt: 6, radius: "xl", ...props }),
      Skeleton(h, { height: 8, mt: 6, width: "70%", radius: "xl", ...props })
    ),
  code: (props) => {
    const animate = props.animate ? "" : "animate: false, "
    return `
import { Skeleton } from "mantine-effect"

const view = (h) =>
  h.div.children(
    Skeleton(h, { ${animate}height: 50, circle: true, mb: "xl" }),
    Skeleton(h, { ${animate}height: 8, radius: "xl" }),
    Skeleton(h, { ${animate}height: 8, mt: 6, radius: "xl" }),
    Skeleton(h, { ${animate}height: 8, mt: 6, width: "70%", radius: "xl" })
  )
`
  },
  controls: [{ prop: "animate", type: "boolean", initialValue: true, libraryValue: null }]
}
