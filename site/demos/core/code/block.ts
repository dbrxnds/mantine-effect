import type { Html } from "@effect/ui/html"
import { Code } from "mantine-effect"

const codeForPreviousDemo = `import type { Html } from "@effect/ui/html"
import { Code } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Code(h).children("React.createElement()")`

export const view = <Msg>(h: Html.H<Msg>) => Code(h, { block: true }).children(codeForPreviousDemo)
