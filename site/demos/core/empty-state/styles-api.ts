import type { View } from "@effect/ui"
import { Button, EmptyState, EmptyStateActions, type EmptyStateOptions } from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "EmptyState",
  render: (h, props) => {
    const emptyState: EmptyStateOptions<never> = {
      icon: MagnifyingGlassIcon(h),
      title: "No results found",
      description:
        "We couldn't find anything matching your search. Try adjusting your filters or searching with different keywords to see more results.",
      ...props
    }
    // EmptyState's return type carries `any` requirements (a port typing gap).
    return EmptyState(h, emptyState).children(
      EmptyStateActions(h, { emptyState }).children(Button(h, { variant: "default" }).children("Reset filters"))
    ) as unknown as View.Input<never>
  },
  code: `
import { Button, EmptyState, EmptyStateActions } from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"

const view = (h) => {
  const emptyState = {
    icon: MagnifyingGlassIcon(h),
    title: "No results found",
    description:
      "We couldn't find anything matching your search. Try adjusting your filters or searching with different keywords to see more results."{{, props}}
  }
  return EmptyState(h, emptyState).children(
    EmptyStateActions(h, { emptyState }).children(Button(h, { variant: "default" }).children("Reset filters"))
  )
}
`
}

export const meta = { centered: true, maxWidth: 440 }
