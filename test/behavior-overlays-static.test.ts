// @vitest-environment happy-dom
import { Affix as MAffix, Dialog as MDialog, LoadingOverlay as MLoadingOverlay, Overlay as MOverlay } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, key, type Scenario, wait } from "./behavior.ts"
import { press } from "./behaviorOverlays.ts"
import { m } from "./parity.ts"

type Props = Record<string, unknown>

/** A button that flips `key` on both sides, outside the component. */
const toggler = (s: Record<string, unknown>, set: any, name: string) =>
  m("button", { className: "toggle", onClick: () => set(name)(!s[name]) }, "Toggle")
const portToggler = (h: any, s: Record<string, unknown>, set: any, name: string) =>
  h.button.class("toggle").on("click", set(name)(!s[name])).children("Toggle")

// Mantine renders Affix (and Dialog's Affix) through `OptionalPortal`, which `env="test"` leaves in
// place, as the port's Affix always is (Affix.ts' header).
describe("Dialog behavior", () => {
  const dialog = (props: Props, steps: Scenario["steps"], opened = true): Scenario => ({
    initial: { opened },
    mantine: (s, set) =>
      m(
        "div",
        null,
        toggler(s, set, "opened"),
        m(MDialog, { ...props, opened: s.opened, onClose: () => set("opened")(false) }, "Subscribe")
      ),
    port: (M, h, s, set) =>
      h.div.children(
        portToggler(h, s, set, "opened"),
        M.Dialog(h, { ...(props as any), opened: s.opened as boolean, onClose: set("opened")(false), children: "Subscribe" })
      ),
    steps,
    keep: ARIA_STATES
  })

  it.live("the close button asks to close it, the caller reopens it", () =>
    behaviorParity(dialog({ withCloseButton: true }, [press(".mantine-Dialog-closeButton"), wait(30), click(".toggle"), wait(30)])))

  it.live("without the close button", () => behaviorParity(dialog({}, [click(".toggle"), wait(30), click(".toggle"), wait(30)])))

  it.live("Escape does nothing (not a modal)", () =>
    behaviorParity(dialog({ withCloseButton: true }, [key("Escape", { focus: ".toggle" }), wait(30)])))

  it.live("keepMounted: hidden once closed", () =>
    behaviorParity(dialog({ keepMounted: true, withCloseButton: true }, [press(".mantine-Dialog-closeButton"), wait(30), click(".toggle"), wait(30)])))

  it.live("transition callbacks", () =>
    behaviorParity({
      initial: { opened: false },
      mantine: (s, set) =>
        m(
          "div",
          null,
          toggler(s, set, "opened"),
          m(MDialog, {
            opened: s.opened,
            transitionProps: {
              duration: 0,
              onEnter: () => set("phase")("enter"),
              onEntered: () => set("phase")("entered"),
              onExit: () => set("phase")("exit"),
              onExited: () => set("phase")("exited")
            }
          }, "Subscribe")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          portToggler(h, s, set, "opened"),
          M.Dialog(h, {
            opened: s.opened as boolean,
            transitionProps: {
              duration: 0,
              onEnter: set("phase")("enter"),
              onEntered: set("phase")("entered"),
              onExit: set("phase")("exit"),
              onExited: set("phase")("exited")
            },
            children: "Subscribe"
          })
        ),
      steps: [click(".toggle"), wait(30), click(".toggle"), wait(30)],
      keep: ARIA_STATES
    }))
})

describe("LoadingOverlay behavior", () => {
  const overlay = (props: Props, steps: Scenario["steps"]): Scenario => ({
    initial: { visible: false },
    mantine: (s, set) =>
      m(
        "div",
        { className: "box", style: { position: "relative" } },
        toggler(s, set, "visible"),
        m(MLoadingOverlay, {
          ...props,
          visible: s.visible,
          onEnter: () => set("phase")("enter"),
          onEntered: () => set("phase")("entered"),
          onExit: () => set("phase")("exit"),
          onExited: () => set("phase")("exited")
        })
      ),
    port: (M, h, s, set) =>
      h.div.class("box").style({ position: "relative" }).children(
        portToggler(h, s, set, "visible"),
        M.LoadingOverlay(h, {
          ...(props as any),
          visible: s.visible as boolean,
          onEnter: set("phase")("enter"),
          onEntered: set("phase")("entered"),
          onExit: set("phase")("exit"),
          onExited: set("phase")("exited")
        })
      ),
    steps,
    keep: ARIA_STATES
  })

  it.live("visible shows it, its callbacks follow the transition", () =>
    behaviorParity(overlay({}, [click(".toggle"), wait(30), click(".toggle"), wait(30)])))

  it.live("a fade with a duration", () =>
    behaviorParity(overlay({ transitionProps: { transition: "fade", duration: 0 } }, [click(".toggle"), wait(30), click(".toggle"), wait(30)])))

  it.live("keepMounted", () =>
    behaviorParity(overlay({ transitionProps: { keepMounted: true, duration: 0 } }, [click(".toggle"), wait(30), click(".toggle"), wait(30)])))
})

describe("Overlay behavior", () => {
  it.live("a press on it reaches the caller", () =>
    behaviorParity({
      initial: { pressed: 0 },
      mantine: (s, set) => m(MOverlay, { onClick: () => set("pressed")((s.pressed as number) + 1) }),
      port: (M, h, s, set) => M.Overlay(h).on("click", set("pressed")((s.pressed as number) + 1)),
      steps: [press(".mantine-Overlay-root"), press(".mantine-Overlay-root")]
    }))
})

describe("Affix behavior", () => {
  it.live("its content stays interactive", () =>
    behaviorParity({
      initial: { pressed: 0 },
      mantine: (s, set) =>
        m(MAffix, { position: { bottom: 20, right: 20 } }, m("button", { onClick: () => set("pressed")((s.pressed as number) + 1) }, "Up")),
      port: (M, h, s, set) =>
        M.Affix(h, { position: { bottom: 20, right: 20 } }).children(
          h.button.on("click", set("pressed")((s.pressed as number) + 1)).children("Up")
        ),
      steps: [press("button"), press("button")]
    }))
})
