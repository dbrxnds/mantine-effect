import type { Html } from "@effect/ui/html"
import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIndicator,
  EmptyStateTitle
} from "mantine-effect"
import { MagnifyingGlassIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  EmptyState(h).children(
    EmptyStateIndicator(h).children(MagnifyingGlassIcon(h)),
    EmptyStateTitle(h).children("No results found"),
    EmptyStateDescription(h).children(
      "We couldn't find anything matching your search. Try adjusting your filters or searching with different keywords to see more results."
    ),
    EmptyStateActions(h).children(
      Button(h, { variant: "default" }).children("Reset filters"),
      Button(h, { variant: "default" }).children("Create new")
    )
  )

export const meta = { centered: true, maxWidth: 440 }
