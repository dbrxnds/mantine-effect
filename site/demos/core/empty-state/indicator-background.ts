import type { Html } from "@effect/ui/html"
import { Button, EmptyState, EmptyStateActions, EmptyStateDescription } from "mantine-effect"
import { ShoppingCartSimpleIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  const emptyState = {
    withIndicatorBackground: true,
    icon: ShoppingCartSimpleIcon(h),
    title: "Your cart is empty"
  }
  return EmptyState(h, emptyState).children(
    EmptyStateDescription(h, { emptyState }).children(
      "Your shopping cart is empty right now. Browse our catalog and add the items you like to get started with your first order."
    ),
    EmptyStateActions(h, { emptyState }).children(Button(h, { variant: "default" }).children("Browse products"))
  )
}

export const meta = { centered: true, maxWidth: 440 }
