// @vitest-environment happy-dom
import { Popover as MPopover } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay, HtmlScene, TestAnimationFrames } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { Popover as KitPopover, PopoverEvents, Positioning } from "@effect/ui-kit"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { Transition, TransitionEvents } from "../src/components/Transition.ts"
import {
  arrowStyle,
  mergeDropdownStyle,
  Popover,
  PopoverContextMenu,
  PopoverDropdown,
  PopoverTarget,
  toPositioning,
  TrackDropdownFocus
} from "../src/components/Popover.ts"
import type { NormalNode } from "./parity.ts"
import { m, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"
import { expectOverlayParity, KIT_VARS } from "./overlayParity.ts"

// The port wraps target and dropdown in a `display: contents` div, and the
// dropdown in the kit's portal and positioner.
const kitWrapper = (node: NormalNode) =>
  node.attrs.class === undefined && node.tag === "div" &&
  (node.attrs.popover !== undefined || node.attrs.role === "presentation" || node.attrs.style !== undefined ||
    node.attrs["data-mantine-hide-detached"] !== undefined)

const base = { opened: true, withinPortal: false }

const port = (props: Record<string, unknown>, opened = true) => (h: Html.H<never>) =>
  Popover(h, {
    ...(props as any),
    opened,
    children: (popover) => [
      PopoverTarget(popover, h.button.children("Toggle")),
      PopoverDropdown(popover).children("Dropdown")
    ]
  })

const mantine = (props: Record<string, unknown>, opened = true) =>
  m(MPopover, { ...base, ...props, opened }, m(MPopover.Target, null, m("button", null, "Toggle")), m(MPopover.Dropdown, null, "Dropdown"))

const find = (nodes: ReadonlyArray<NormalNode | string>, match: (node: NormalNode) => boolean): Array<NormalNode> => {
  const out: Array<NormalNode> = []
  for (const node of nodes) {
    if (typeof node === "string") continue
    if (match(node)) out.push(node)
    out.push(...find(node.children, match))
  }
  return out
}

const hasClass = (name: string) => (node: NormalNode) =>
  ((node.attrs.class as ReadonlyArray<string> | undefined) ?? []).includes(name)

/**
 * The inline styles of the elements with `className` on both sides, without
 * Floating UI's `top`/`left` and the `position` the port's dropdown needs
 * inside the kit's positioner (a declared divergence).
 */
const expectStyleParity = (
  portView: (h: Html.H<never>) => unknown,
  mantineElement: Parameters<typeof renderMantine>[0],
  className: string,
  drop: ReadonlyArray<string> = ["top", "left", "position"]
) =>
  Effect.map(renderEffect(portView), (portHtml) => {
    const styles = (nodes: ReadonlyArray<NormalNode | string>) =>
      find(nodes, hasClass(className)).map((node) => {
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

const parityOptions = {
  unwrap: kitWrapper,
  // The kit owns the trigger (`type="button"`, ids, ARIA) and the dropdown's tabindex.
  ignore: ["tabindex", "type"]
}

describe("Popover parity (opened)", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["radius and shadow", { radius: "md", shadow: "xl" }],
    ["position top-start, fixed", { position: "top-start", floatingStrategy: "fixed" }],
    ["arrow on the side", { withArrow: true, position: "bottom-start" }],
    ["arrow centred", { withArrow: true, arrowPosition: "center", position: "right" }],
    ["arrow merged", { withArrow: true, arrowPosition: "merge", position: "bottom-end", arrowSize: 10 }],
    ["arrow radius, offset", { withArrow: true, arrowRadius: 2, arrowOffset: 12, position: "left-end" }],
    ["variant, width, zIndex", { variant: "custom", width: 240, zIndex: 1000 }],
    ["width target", { width: "target" }],
    ["styles api", { classNames: { dropdown: "mine" }, styles: { dropdown: { color: "red" } } }],
    ["transition", { transitionProps: { transition: "pop", duration: 300, timingFunction: "linear" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectOverlayParity(port(props), mantine(props), parityOptions))
    it.effect(`${name}: inline styles`, () =>
      expectStyleParity(
        port(props),
        mantine(props),
        "mantine-Popover-dropdown",
        // Floating UI sets the width of `width: "target"` from a measurement; the port uses the kit's variable.
        props.width === "target" ? ["top", "left", "position", "width"] : undefined
      ))
    if (props.withArrow) {
      it.effect(`${name}: arrow styles`, () =>
        expectStyleParity(port(props), mantine(props), "mantine-Popover-arrow", ["top", "left"]))
    }
  }

  it.effect("closed: nothing is drawn, as Mantine", () =>
    expectOverlayParity(port({}, false), mantine({}, false), parityOptions))

  it.effect("closed with keepMounted: hidden with display none", () =>
    Effect.gen(function*() {
      const props = { keepMounted: true, keepMountedMode: "display-none" }
      yield* expectOverlayParity(port(props, false), mantine(props, false), parityOptions)
      yield* expectStyleParity(
        port(props, false),
        mantine({ keepMounted: true, keepMountedMode: "display-none" }, false),
        "mantine-Popover-dropdown"
      )
    }))

  it.effect("disabled: no dropdown", () =>
    expectOverlayParity(port({ disabled: true }), mantine({ disabled: true }), parityOptions))

  it.effect("overlay", () =>
    Effect.gen(function*() {
      const props = { withOverlay: true, overlayProps: { backgroundOpacity: 0.3, blur: 2 } }
      yield* expectOverlayParity(port(props), mantine(props), parityOptions)
      yield* expectStyleParity(port(props), mantine(props), "mantine-Popover-overlay")
    }))

  it.effect("a non-button target gets Mantine's target attributes", () =>
    Effect.map(
      renderEffect((h) =>
        Popover(h, {
          opened: true,
          id: "filters",
          children: (popover) => [PopoverTarget(popover, h.span.children("Open")), PopoverDropdown(popover).children("D")]
        })
      ),
      (html) => {
        assert.include(html, `id="filters"`)
        assert.include(html, `aria-haspopup="dialog"`)
        assert.include(html, `aria-expanded="true"`)
        assert.include(html, `aria-controls="filters-dropdown"`)
        assert.include(html, `id="filters-dropdown"`)
      }
    ))
})

describe("Popover helpers", () => {
  it("maps offset and middlewares to the kit", () => {
    assert.deepStrictEqual(toPositioning({ offset: 8, withArrow: true, arrowSize: 7, shiftPadding: 5 }), {
      sideOffset: 11.5,
      alignOffset: 0,
      collisionPadding: 5,
      collisionAvoidance: { side: "flip", align: "shift", fallbackAxisSide: "none" }
    })
    const axes = toPositioning({
      offset: { mainAxis: 4, crossAxis: 10 },
      withArrow: true,
      arrowSize: 7,
      shiftPadding: 5,
      middlewares: { flip: false, shift: { padding: 12 } }
    })
    assert.deepStrictEqual(axes, {
      sideOffset: 4,
      alignOffset: 10,
      collisionPadding: 12,
      collisionAvoidance: { side: "none", align: "shift", fallbackAxisSide: "none" }
    })
  })

  it("merged arrows and their dropdown corners", () => {
    assert.deepStrictEqual(mergeDropdownStyle("top", "start"), { borderBottomLeftRadius: "0" })
    assert.deepStrictEqual(mergeDropdownStyle("right", "end"), { borderBottomLeftRadius: "0" })
    assert.isUndefined(mergeDropdownStyle("bottom", "center"))
    const merged = arrowStyle({ side: "left", align: "start", arrowSize: 6, arrowOffset: 5, arrowRadius: 0, arrowPosition: "merge" })
    assert.deepStrictEqual(merged, {
      width: "6px",
      height: "6px",
      position: "absolute",
      right: "-6px",
      top: "0",
      clipPath: "polygon(0% 0%, 100% 0%, 0% 100%)"
    } as any)
  })
})

const FiltersMessage = UiSchema.TaggedEnum({
  RequestedOpenFilters: {},
  RequestedCloseFilters: {},
  DismissedFilters: {},
  OpenedFilters: {},
  ClosedFilters: {},
  EnteredFilters: {},
  ExitedFilters: {}
})

const Filters = Html.component({
  name: "Filters",
  props: Schema.Struct({
    closeOnEscape: Schema.optional(Schema.Boolean),
    closeOnClickOutside: Schema.optional(Schema.Boolean),
    span: Schema.optional(Schema.Boolean)
  }),
  model: Schema.Struct({ opened: Schema.Boolean, log: Schema.Array(Schema.String) }),
  message: FiltersMessage
}).make({
  init: () => ({ opened: false, log: [] }),
  update: ($, message) => {
    const logged = $.evolve({ log: (log) => [...log, message._tag] })
    return message._tag === "RequestedOpenFilters"
      ? logged.evolve({ opened: true })
      : message._tag === "RequestedCloseFilters" || message._tag === "DismissedFilters"
      ? logged.evolve({ opened: false })
      : logged
  },
  view: (h, model) =>
    h.div(
      h.p(`log: ${model.log.join(",")}`),
      Popover(h, {
        opened: model.opened,
        closeOnEscape: h.props.closeOnEscape,
        closeOnClickOutside: h.props.closeOnClickOutside,
        onChange: (opened) => opened ? FiltersMessage.RequestedOpenFilters() : FiltersMessage.RequestedCloseFilters(),
        onDismiss: FiltersMessage.DismissedFilters(),
        onOpen: FiltersMessage.OpenedFilters(),
        onClose: FiltersMessage.ClosedFilters(),
        onEnterTransitionEnd: FiltersMessage.EnteredFilters(),
        onExitTransitionEnd: FiltersMessage.ExitedFilters(),
        children: (popover) => [
          h.props.span === true
            ? PopoverTarget(popover, h.span.attr("data-testid", "target").children("Filters"))
            : PopoverTarget(popover, h.button.children("Filters")),
          PopoverDropdown(popover).children(h.p("Filter form"))
        ]
      })
    )
})

describe("Popover behaviour", () => {
  it.effect("requests reach the caller; Escape and outside presses also dismiss", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Filters, {})
      s.expect(Locator.className("mantine-Popover-dropdown")).toBeAbsent()
        .childEmit(KitPopover, PopoverEvents.RequestedOpen({ triggerId: null, reason: "trigger-press" }))
        .expectMount(TrackDropdownFocus({ dropdownSelector: `[id="_1b_Filters-mantine_19_Popover-dropdown"]`, closeOnEscape: true, autofocus: false, unfocusableSelector: null, returnSelector: null, returnFocus: false }))
        .expect(Locator.className("mantine-Popover-dropdown")).toHaveAttributes({ "data-position": "bottom" })
        .expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "true" })
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "escape-key" }))
        // One event, one message: `onDismiss` stands for the close request.
        .expect(Locator.text("log: RequestedOpenFilters,DismissedFilters")).toExist()
        .expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "false" })
    }))

  it.effect("closeOnEscape and closeOnClickOutside: false drop those requests", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Filters, { closeOnEscape: false, closeOnClickOutside: false })
      s.childEmit(KitPopover, PopoverEvents.RequestedOpen({ triggerId: null, reason: "trigger-press" }))
        .expectMount(TrackDropdownFocus({ dropdownSelector: `[id="_1b_Filters-mantine_19_Popover-dropdown"]`, closeOnEscape: false, autofocus: false, unfocusableSelector: null, returnSelector: null, returnFocus: false }))
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "escape-key" }))
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "outside-press" }))
        .expect(Locator.text("log: RequestedOpenFilters")).toExist()
        // Focus leaving isn't a close in Mantine.
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "focus-out" }))
        .expect(Locator.text("log: RequestedOpenFilters")).toExist()
        .childEmit(KitPopover, PopoverEvents.RequestedClose({ reason: "trigger-press" }))
        .expect(Locator.text("log: RequestedOpenFilters,RequestedCloseFilters")).toExist()
    }))

  it.effect("transition events report Mantine's onEnterTransitionEnd and onExitTransitionEnd", () =>
    Effect.gen(function*() {
      const s = yield* HtmlScene.make(Filters, {})
      s.childEmit(Transition, "dropdown", TransitionEvents.Entered())
        .childEmit(Transition, "dropdown", TransitionEvents.Exited())
        .expect(Locator.text("log: EnteredFilters,ExitedFilters")).toExist()
    }))

  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("pressing the target toggles; the exit keeps the dropdown until it ends", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Filters, {})
        yield* play.click(Locator.tag("button"))
        yield* play.expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "true" })
        yield* paint
        yield* TestClock.adjust("200 millis")
        yield* play.expect(Locator.className("mantine-Popover-dropdown")).toExist()
        yield* play.expect(Locator.text("log: RequestedOpenFilters,OpenedFilters,EnteredFilters")).toExist()
        yield* play.click(Locator.tag("button"))
        yield* play.expect(Locator.tag("button")).toHaveAttributes({ "aria-expanded": "false" })
        yield* paint
        // Mid-exit: still drawn, in Mantine's out styles.
        yield* play.expect(Locator.className("mantine-Popover-dropdown")).toHaveAttributes({ style: /opacity:0/ })
        yield* TestClock.adjust("200 millis")
        yield* play.expect(Locator.className("mantine-Popover-dropdown")).toBeAbsent()
        yield* play.expect(
          Locator.text("log: RequestedOpenFilters,OpenedFilters,EnteredFilters,RequestedCloseFilters,ClosedFilters,ExitedFilters")
        ).toExist()
      }))

    it.effect("a target that isn't a button toggles too", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Filters, { span: true })
        yield* play.click(Locator.testId("target"))
        yield* play.expect(Locator.testId("target")).toHaveAttributes({ "aria-expanded": "true" })
      }))
  })
})

/** Two animation frames: the Transition's wait for paint. */
const paint = Effect.gen(function*() {
  yield* TestAnimationFrames.fire(16)
  yield* TestAnimationFrames.fire(16)
  yield* TestHost.settle
})

const PlacedMessage = UiSchema.TaggedEnum({ ChangedPosition: { position: Schema.String } })

const Placed = Html.component({
  name: "Placed",
  model: Schema.Struct({ positions: Schema.Array(Schema.String) }),
  message: PlacedMessage
}).make({
  init: () => ({ positions: [] }),
  update: { ChangedPosition: ($, { position }) => $.evolve({ positions: (all) => [...all, position] }) },
  view: (h, model) =>
    h.div(
      h.p(`positions: ${model.positions.join(",")}`),
      Popover(h, {
        opened: true,
        position: "bottom-start",
        onPositionChange: (position) => PlacedMessage.ChangedPosition({ position }),
        children: (popover) => [PopoverTarget(popover, h.button.children("T")), PopoverDropdown(popover).children("D")]
      })
    )
})

describe("Popover onPositionChange", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("reports the position the kit flipped to, not the first one", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Placed, {})
        yield* play.mounted(Positioning.TrackPosition, { side: "top", align: "start", anchorHidden: false, arrowUncentered: false })
        yield* play.expect(Locator.text("positions: top-start")).toExist()
        yield* play.expect(Locator.className("mantine-Popover-dropdown")).toHaveAttributes({ "data-position": "top-start" })
      }))
  })
})

const ContextMessage = UiSchema.TaggedEnum({ RequestedOpenContext: {}, RequestedCloseContext: {} })

const Context = Html.component({
  name: "Context",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: ContextMessage
}).make({
  init: () => ({ opened: false }),
  update: {
    RequestedOpenContext: ($) => $.evolve({ opened: true }),
    RequestedCloseContext: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Popover(h, {
      opened: model.opened,
      onChange: (opened) => opened ? ContextMessage.RequestedOpenContext() : ContextMessage.RequestedCloseContext(),
      children: (popover) => [
        // The target keeps its own style (a Paper's padding…), with the touch styles after it.
        PopoverContextMenu(popover, h.div.attr("data-testid", "area").style({ padding: "32px" }).children("Right click here")),
        PopoverDropdown(popover).children("Actions")
      ]
    })
})

describe("PopoverContextMenu", () => {
  it.layer(Layer.merge(TestHost.layer(), TestAnimationFrames.layer), { buildPerTest: true })("as a Play", (it) => {
    it.effect("a right click opens the dropdown at the pointer; a long press too", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Context, {})
        yield* play.expect(Locator.testId("area")).toHaveAttributes({ style: /^padding:32px;.*user-select:none/ })
        yield* play.fire(Locator.testId("area"), "contextmenu", { x: 40, y: 50, button: 2 } as any)
        yield* play.expect(Locator.testId("area")).toHaveAttributes({ "data-expanded": "true" })
        yield* play.expect(Locator.className("mantine-Popover-dropdown")).toExist()
      }))

    it.effect("a touch held for longPressDelay opens it", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Context, {})
        yield* play.fire(Locator.testId("area"), "pointerdown", { x: 5, y: 5, pointerType: "touch" } as any)
        yield* TestClock.adjust("499 millis")
        yield* play.expect(Locator.testId("area")).toHaveAttributes({ "data-expanded": false })
        yield* TestClock.adjust("1 millis")
        yield* play.expect(Locator.testId("area")).toHaveAttributes({ "data-expanded": "true" })
      }))
  })
})



