import type { Html } from "@effect/ui/html"
import { Code } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => Code(h).children("React.createElement()")
