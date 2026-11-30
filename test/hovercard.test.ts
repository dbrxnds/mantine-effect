// @vitest-environment happy-dom
import { HoverCard as MHoverCard } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { HoverCard, HoverCardDropdown, HoverCardGroup, HoverCardTarget } from "../src/components/HoverCard.ts"
import { TrackFloating } from "../src/components/Popover.ts"
import type { NormalNode } from "./parity.ts"
import { m, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"
import { expectOverlayParity, KIT_VARS } from "./overlayParity.ts"

// ---------------------------------------------------------------------------
// Local helpers (shared overlay helpers live in each overlay test file)
// ---------------------------------------------------------------------------

// The port's kit wrappers: `display: contents` divs, portals and positioners.
const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined ||
    node.attrs["data-mantine-hide-detached"] !== undefined)

const findNodes = (nodes: ReadonlyArray<NormalNode | string>, match: (node: NormalNode) => boolean): Array<NormalNode> => {
  const out: Array<NormalNode> = []
  for (const node of nodes) {
    if (typeof node === "string") continue
    if (match(node)) out.push(node)
    out.push(...findNodes(node.children, match))
  }
  return out
}

/**
 * The inline styles of the elements with `className` on both sides, without
 * Floating UI's `top`/`left`, the `position` a dropdown needs inside the
 * kit's positioner (a declared divergence) and the kit's own variables.
 */
const expectStyleParity = (
  portView: (h: Html.H<never>) => unknown,
  mantineElement: Parameters<typeof renderMantine>[0],
  className: string,
  drop: ReadonlyArray<string> = ["top", "left", "position"]
) =>
  Effect.map(renderEffect(portView), (portHtml) => {
    const styles = (nodes: ReadonlyArray<NormalNode | string>) =>
      findNodes(nodes, (node) => ((node.attrs.class as ReadonlyArray<string> | undefined) ?? []).includes(className)).map((node) => {
        const style = { ...(node.attrs.style as Record<string, string> | undefined) }
        for (const name of drop) delete style[name]
        for (const name of KIT_VARS) delete style[name]
        return style
      })
    const mantineHtml = renderMantine(mantineElement)
    assert.deepStrictEqual(
      styles(normalizeEffect(portHtml)),
      styles(normalizeMantine(mantineHtml)),
      `port: ${portHtml}\nmantine: ${mantineHtml}`
    )
  })

/** Two animation frames: the Transition's wait for paint. */
const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire(16)
  yield* TestAnimationFrames.fire(16)
  yield* TestHost.settle
})

const port = (props: Record<string, unknown>) => (h: Html.H<never>) =>
  HoverCard(h, {
    ...(props as any),
    initiallyOpened: true,
    children: (hoverCard) => [
      HoverCardTarget(hoverCard, h.button.children("Hover")),
      HoverCardDropdown(hoverCard).children("Card")
    ]
  })

const mantine = (props: Record<string, unknown>) =>
  m(
    MHoverCard,
    { ...props, initiallyOpened: true, withinPortal: false },
    m(MHoverCard.Target, null, m("button", null, "Hover")),
    m(MHoverCard.Dropdown, null, "Card")
  )

describe("HoverCard parity (initially opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["arrow, shadow, width", { withArrow: true, shadow: "md", width: 280 }],
    ["position, radius, zIndex", { position: "right-end", radius: "lg", zIndex: 50 }],
    ["role tooltip", { role: "tooltip" }],
    ["transition", { transitionProps: { transition: "pop-top-left", duration: 220 } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectOverlayParity(port(props), mantine(props), { unwrap: kitWrapper, ignore: ["type"] }))
    it.effect(`${name}: inline styles`, () => expectStyleParity(port(props), mantine(props), "mantine-HoverCard-dropdown"))
  }

  it.effect("the target gets Popover's target attributes; the dropdown is labelled by it", () =>
    Effect.map(
      renderEffect((h) =>
        HoverCard(h, {
          id: "card",
          initiallyOpened: true,
          children: (hoverCard) => [HoverCardTarget(hoverCard, h.a.attr("href", "#").children("@ada")), HoverCardDropdown(hoverCard).children("Ada")]
        })
      ),
      (html) => {
        assert.match(html, /<a href="#" aria-haspopup="dialog" aria-expanded="true" aria-controls="card-dropdown" id="card"/)
        assert.match(html, /role="dialog" id="card-dropdown" aria-labelledby="card" tabindex="-1"/)
      }
    ))

  it.effect("closed: nothing is drawn", () =>
    expectOverlayParity(
      (h) =>
        HoverCard(h, {
          children: (hoverCard) => [HoverCardTarget(hoverCard, h.button.children("Hover")), HoverCardDropdown(hoverCard).children("Card")]
        }),
      m(MHoverCard, { withinPortal: false }, m(MHoverCard.Target, null, m("button", null, "Hover")), m(MHoverCard.Dropdown, null, "Card")),
      { unwrap: kitWrapper, ignore: ["type"] }
    ))
})

const ProfileMessage = UiSchema.TaggedEnum({ OpenedCard: {}, ClosedCard: {}, DismissedCard: {} })

const Profile = Html.component({
  name: "Profile",
  props: Schema.Struct({ openDelay: Schema.optional(Schema.Number), focus: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ log: Schema.Array(Schema.String) }),
  message: ProfileMessage
}).make({
  init: () => ({ log: [] }),
  update: ($, message) => $.evolve({ log: (log) => [...log, message._tag] }),
  view: (h, model) =>
    h.div(
      h.p(`log: ${model.log.join(",")}`),
      HoverCard(h, {
        openDelay: h.props.openDelay,
        events: { focus: h.props.focus },
        onOpen: ProfileMessage.OpenedCard(),
        onClose: ProfileMessage.ClosedCard(),
        onDismiss: ProfileMessage.DismissedCard(),
        children: (hoverCard) => [
          HoverCardTarget(hoverCard, h.button.children("@effect")),
          HoverCardDropdown(hoverCard).attr("data-testid", "card").children("Profile card")
        ]
      })
    )
})

const target = Locator.tag("button")
const card = Locator.className("mantine-HoverCard-dropdown")
const enter = { pointerType: "mouse", x: 1, y: 1 }

describe("HoverCard behaviour", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("hovering opens at once; leaving closes after closeDelay (150ms) with the exit transition", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Profile, {})
        yield* play.fire(target, "pointerenter", enter)
        yield* play.expect(Locator.text("log: OpenedCard")).toExist()
        yield* play.expect(target).toHaveAttributes({ "aria-expanded": "true" })
        yield* paint
        yield* play.fire(target, "pointerleave", enter)
        yield* TestClock.adjust("149 millis")
        yield* play.expect(Locator.text("log: OpenedCard")).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.text("log: OpenedCard,ClosedCard")).toExist()
        yield* paint
        yield* play.expect(card).toHaveAttributes({ style: /opacity:0/ })
        yield* TestClock.adjust("150 millis")
        yield* play.expect(card).toBeAbsent()
      }))

    it.effect("openDelay waits; leaving before it ends cancels the open", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Profile, { openDelay: 300 })
        yield* play.fire(target, "pointerenter", enter)
        yield* TestClock.adjust("200 millis")
        yield* play.fire(target, "pointerleave", enter)
        yield* TestClock.adjust("200 millis")
        yield* play.expect(card).toBeAbsent()
        yield* play.fire(target, "pointerenter", enter)
        yield* TestClock.adjust("300 millis")
        yield* play.expect(Locator.text("log: OpenedCard")).toExist()
      }))

    it.effect("the pointer on the dropdown keeps it open", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Profile, {})
        yield* play.fire(target, "pointerenter", enter)
        yield* paint
        yield* play.fire(target, "pointerleave", enter)
        yield* play.fire(card, "pointerenter", enter)
        yield* TestClock.adjust("500 millis")
        yield* play.expect(Locator.text("log: OpenedCard")).toExist()
        yield* play.fire(card, "pointerleave", enter)
        yield* TestClock.adjust("150 millis")
        yield* play.expect(Locator.text("log: OpenedCard,ClosedCard")).toExist()
      }))

    it.effect("touch hovers don't count; keyboard focus opens; Escape dismisses", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Profile, {})
        yield* play.fire(target, "pointerenter", { pointerType: "touch", x: 0, y: 0 })
        yield* play.expect(card).toBeAbsent()
        yield* play.fire(target, "focus", { focusVisible: true })
        yield* play.expect(Locator.text("log: OpenedCard")).toExist()
        yield* play.mounted(TrackFloating, { _tag: "Dismiss", request: { reason: "escape-key", pointerType: "" } })
        yield* play.expect(Locator.text("log: OpenedCard,ClosedCard,DismissedCard")).toExist()
      }))

    it.effect("events.focus: false ignores focus", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Profile, { focus: false })
        yield* play.fire(target, "focus", { focusVisible: true })
        yield* play.expect(card).toBeAbsent()
      }))
  })
})

const GroupMessage = UiSchema.TaggedEnum({ OpenedFirst: {}, ClosedFirst: {}, OpenedSecond: {}, ClosedSecond: {} })

const Group = Html.component({
  name: "Group",
  model: Schema.Struct({ log: Schema.Array(Schema.String) }),
  message: GroupMessage
}).make({
  init: () => ({ log: [] }),
  update: ($, message) => $.evolve({ log: (log) => [...log, message._tag] }),
  view: (h, model) =>
    h.div(
      h.p(`log: ${model.log.join(",")}`),
      HoverCardGroup(h, {
        openDelay: 400,
        closeDelay: 100,
        children: [
          HoverCard(h, {
            key: "first",
            onOpen: GroupMessage.OpenedFirst(),
            onClose: GroupMessage.ClosedFirst(),
            children: (hoverCard) => [
              HoverCardTarget(hoverCard, h.button.children("First")),
              HoverCardDropdown(hoverCard).children("First card")
            ]
          }),
          HoverCard(h, {
            key: "second",
            onOpen: GroupMessage.OpenedSecond(),
            onClose: GroupMessage.ClosedSecond(),
            children: (hoverCard) => [
              HoverCardTarget(hoverCard, h.button.children("Second")),
              HoverCardDropdown(hoverCard).children("Second card")
            ]
          })
        ]
      })
    )
})

describe("HoverCardGroup", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("the group's openDelay applies; once one is open, the next opens at once and the first closes", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Group, {})
        yield* play.fire(Locator.and(Locator.tag("button"), Locator.text("First")), "pointerenter", enter)
        yield* TestClock.adjust("399 millis")
        yield* play.expect(Locator.text("log: ")).toExist()
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.text("log: OpenedFirst")).toExist()
        yield* play.fire(Locator.and(Locator.tag("button"), Locator.text("First")), "pointerleave", enter)
        yield* play.fire(Locator.and(Locator.tag("button"), Locator.text("Second")), "pointerenter", enter)
        yield* play.expect(Locator.text("log: OpenedFirst,OpenedSecond,ClosedFirst")).toExist()
      }))
  })
})
