/**
 * HoverCard — Mantine `HoverCard` (with `HoverCardTarget` and
 * `HoverCardDropdown`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/HoverCard`, which is Mantine's
 * `Popover` opened by hovering the target, with the static selector
 * `HoverCard` (`mantine-HoverCard-dropdown`). This port is the same: the
 * `Popover` port with the kit's `openOnHover` trigger, `openDelay` (0) and
 * `closeDelay` (150) as the kit's hover delays.
 *
 *   HoverCard(h, {
 *     opened: model.card,
 *     onOpen: Msg.RequestedOpenCard(),
 *     onClose: Msg.RequestedCloseCard(),
 *     children: (hoverCard) => [
 *       HoverCardTarget(hoverCard, h.button.children("Hover me")),
 *       HoverCardDropdown(hoverCard).children("Card")
 *     ]
 *   })
 *
 * Declared divergences:
 * - Controlled: Mantine's HoverCard keeps `opened` itself (`initiallyOpened`);
 *   here the caller owns `opened` and gets `onOpen`/`onClose` requests, as
 *   Effect UI popups do. There is no `initiallyOpened`.
 * - Built on the kit's `Popover` with `openOnHover`, not on `PreviewCard`:
 *   `PreviewCard` only takes an `<a>` trigger and gives the popup no role,
 *   while Mantine's HoverCard target can be any button and its dropdown is
 *   `role="dialog"`, which the kit's hover-opened Popover matches (no focus
 *   move, never modal, closes `closeDelay` after the pointer leaves).
 * - `HoverCard.Group` isn't ported.
 * - Everything `Popover.ts` declares (top layer, kit positioner, no
 *   transition, dropdown kept in the page while closed, `<button>` target).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import {
  type DropdownOptions,
  type PopoverContext,
  PopoverDropdown,
  type PopoverOptions,
  popoverRoot,
  PopoverTarget
} from "./Popover.ts"

export type HoverCardContext<Msg> = PopoverContext<Msg>

export interface HoverCardOptions<Msg> extends Omit<PopoverOptions<Msg>, "staticSelector" | "children"> {
  /** Milliseconds the pointer rests on the target before opening, `0` by default. */
  readonly openDelay?: number | undefined
  /** Milliseconds after the pointer leaves before closing, `150` by default. */
  readonly closeDelay?: number | undefined
  readonly children: (hoverCard: HoverCardContext<Msg>) => View.Input<Msg>
}

export const HoverCard = <Msg>(h: Html.H<Msg>, options: HoverCardOptions<Msg>) => {
  const { openDelay, closeDelay, ...rest } = options
  return popoverRoot(h, { ...rest, staticSelector: "HoverCard" }, {
    delay: openDelay ?? 0,
    closeDelay: closeDelay ?? 150
  })
}

/** Mantine's `HoverCardTarget`: resting the pointer on it asks to open. */
export const HoverCardTarget = <Msg, B extends View.PartTarget<"button">>(
  hoverCard: HoverCardContext<Msg>,
  element: B
): ReturnType<B["attr"]> => PopoverTarget(hoverCard, element)

/** Mantine's `HoverCardDropdown`: `.children(...)` lands in it. */
export const HoverCardDropdown = <Msg>(hoverCard: HoverCardContext<Msg>, options: DropdownOptions = {}) =>
  PopoverDropdown(hoverCard, options)
