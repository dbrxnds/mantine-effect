import type { Html } from "@effect/ui/html"
import { CloseButton } from "mantine-effect"
import { XCircleIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => CloseButton(h, { icon: XCircleIcon(h, { size: 18 }) })

export const meta = { centered: true }
