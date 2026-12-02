// @vitest-environment happy-dom
import {
  ActionIcon as MActionIcon,
  Burger as MBurger,
  Button as MButton,
  CloseButton as MCloseButton,
  ColorSwatch as MColorSwatch,
  CopyButton as MCopyButton,
  Toggle as MToggle,
  UnstyledButton as MUnstyledButton
} from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import { createElement } from "react"
import { ARIA_STATES, behaviorParity, click, clickText, focus, key, type Step, step, wait } from "./behavior.ts"
import { CopyButton } from "../src/components/CopyButton.ts"
import { m } from "./parity.ts"

const KEEP = [...ARIA_STATES, "aria-busy", "aria-label", "href"]

/** Presses, Enter and Space on the first button, then Tab away and back. */
const pressAll = (selector = "button"): ReadonlyArray<Step> => [
  click(selector),
  key("Enter"),
  key(" "),
  key("Tab"),
  key("Tab", { shiftKey: true }),
  key("Enter")
]

/** A second button that flips a flag, beside the component under test. */
const flip = (label: string) => step(`press "${label}"`, (root) => {
  const button = Array.from(root.querySelectorAll("button")).find((b) => b.textContent === label)!
  button.click()
})

describe("behavior parity: Button", () => {
  it.live("press, Enter and Space send onClick", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MButton, { onClick: () => set("n")((s.n as number) + 1) }, "Save"),
      port: (M, h, s, set) => M.Button(h, { onPress: set("n")((s.n as number) + 1) }).children("Save"),
      steps: [...pressAll(), clickText("Save", "span")],
      keep: KEEP
    }))

  it.live("disabled: no clicks, not focusable", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) =>
        m("div", null, m(MButton, { disabled: true, onClick: () => set("n")((s.n as number) + 1) }, "Save"), m(MButton, null, "Other")),
      port: (M, h, s, set) =>
        h.div.children(
          M.Button(h, { disabled: true, onPress: set("n")((s.n as number) + 1) }).children("Save"),
          M.Button(h, {}).children("Other")
        ),
      steps: [click("button"), key("Tab"), key("Enter"), key("Tab", { shiftKey: true })],
      keep: KEEP
    }))

  // Mantine's `data-disabled` only styles the button: its docs pair it with
  // `onClick={(event) => event.preventDefault()}`. The port bakes that in and
  // drops `onPress` (declared in Button.ts), so Mantine's side runs the
  // documented pattern.
  it.live("data-disabled: focusable, clicks cancelled", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MButton, { "data-disabled": true, onClick: (e: any) => e.preventDefault() }, "Save"),
          m(MButton, { onClick: () => set("n")((s.n as number) + 1) }, "Other")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.Button(h, { "data-disabled": true, onPress: set("n")(-1) }).children("Save"),
          M.Button(h, { onPress: set("n")((s.n as number) + 1) }).children("Other")
        ),
      steps: [click("button"), key("Enter"), key(" "), key("Tab"), key("Enter"), key("Tab", { shiftKey: true }), key(" ")],
      keep: KEEP
    }))

  for (const keyed of [false, true]) {
    it.live(`loading toggles on and off, blocks clicks${keyed ? " (keyed: animated loader)" : ""}`, () =>
      behaviorParity({
        initial: { n: 0, loading: false },
        mantine: (s, set) =>
          m(
            "div",
            null,
            m(MButton, { loading: s.loading, onClick: () => set("n")((s.n as number) + 1) }, "Save"),
            m("button", { type: "button", onClick: () => set("loading")(!s.loading) }, "flip")
          ),
        port: (M, h, s, set) =>
          h.div.children(
            M.Button(h, { ...(keyed ? { key: "save" } : {}), loading: s.loading as boolean, onPress: set("n")((s.n as number) + 1) })
              .children("Save"),
            h.button.attr("type", "button").on("click", set("loading")(!s.loading)).children("flip")
          ),
        steps: [click("button"), flip("flip"), wait(200), click("button"), focus("button"), key("Enter"), flip("flip"), wait(200), click("button")],
        keep: KEEP
      }))
  }

  it.live("loading starts true, with sections and fullWidth", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) =>
        m(MButton, { loading: true, fullWidth: true, leftSection: "L", rightSection: "R", onClick: () => set("n")((s.n as number) + 1) }, "Save"),
      port: (M, h, s, set) =>
        M.Button(h, { loading: true, fullWidth: true, leftSection: "L", rightSection: "R", onPress: set("n")((s.n as number) + 1) })
          .children("Save"),
      steps: [click("button"), key("Tab")],
      keep: KEEP
    }))

  it.live("as a link (component a, href)", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MButton, { component: "a", href: "#docs", onClick: () => set("n")((s.n as number) + 1) }, "Docs"),
      port: (M, h, s, set) => M.Button(h, { href: "#docs", onPress: set("n")((s.n as number) + 1) }).children("Docs"),
      steps: [click("a"), key("Enter"), key(" ")],
      keep: KEEP
    }))

  it.live("submit type", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MButton, { type: "submit", onClick: () => set("n")((s.n as number) + 1) }, "Send"),
      port: (M, h, s, set) => M.Button(h, { type: "submit", onPress: set("n")((s.n as number) + 1) }).children("Send"),
      steps: [click("button"), key("Enter")],
      keep: KEEP
    }))

  it.live("Button.Group: Tab and press move through the group", () =>
    behaviorParity({
      initial: { picked: "" },
      mantine: (s, set) =>
        m(
          MButton.Group,
          { orientation: "vertical" },
          m(MButton, { variant: s.picked === "a" ? "filled" : "default", onClick: () => set("picked")("a") }, "A"),
          m(MButton.GroupSection, null, "|"),
          m(MButton, { variant: s.picked === "b" ? "filled" : "default", onClick: () => set("picked")("b") }, "B"),
          m(MButton, { disabled: true, onClick: () => set("picked")("c") }, "C")
        ),
      port: (M, h, s, set) =>
        M.ButtonGroup(h, { orientation: "vertical" }).children(
          M.Button(h, { variant: s.picked === "a" ? "filled" : "default", onPress: set("picked")("a") }).children("A"),
          M.ButtonGroupSection(h).children("|"),
          M.Button(h, { variant: s.picked === "b" ? "filled" : "default", onPress: set("picked")("b") }).children("B"),
          M.Button(h, { disabled: true, onPress: set("picked")("c") }).children("C")
        ),
      steps: [click("button"), key("Tab"), key("Enter"), key("Tab"), clickText("C", "span"), key("Tab", { shiftKey: true }), key(" ")],
      keep: KEEP
    }))
})

describe("behavior parity: ActionIcon", () => {
  it.live("press, Enter and Space send onClick", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MActionIcon, { "aria-label": "Settings", onClick: () => set("n")((s.n as number) + 1) }, "⚙"),
      port: (M, h, s, set) => M.ActionIcon(h, { "aria-label": "Settings", onPress: set("n")((s.n as number) + 1) }).children("⚙"),
      steps: pressAll(),
      keep: KEEP
    }))

  it.live("disabled and data-disabled", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MActionIcon, { disabled: true, onClick: () => set("n")((s.n as number) + 1) }, "a"),
          m(MActionIcon, { "data-disabled": true, onClick: (e: any) => e.preventDefault() }, "b"),
          m(MActionIcon, { onClick: () => set("n")((s.n as number) + 10) }, "c")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.ActionIcon(h, { disabled: true, onPress: set("n")((s.n as number) + 1) }).children("a"),
          M.ActionIcon(h, { "data-disabled": true, onPress: set("n")(-1) }).children("b"),
          M.ActionIcon(h, { onPress: set("n")((s.n as number) + 10) }).children("c")
        ),
      steps: [click("button"), click("button", 1), key("Enter"), key(" "), key("Tab"), key("Enter"), key("Tab", { shiftKey: true })],
      keep: KEEP
    }))

  for (const keyed of [false, true]) {
    it.live(`loading: aria-busy, loader, no clicks${keyed ? " (keyed)" : ""}`, () =>
      behaviorParity({
        initial: { n: 0, loading: true },
        mantine: (s, set) =>
          m(
            "div",
            null,
            m(MActionIcon, { loading: s.loading, onClick: () => set("n")((s.n as number) + 1) }, "x"),
            m("button", { type: "button", onClick: () => set("loading")(!s.loading) }, "flip")
          ),
        port: (M, h, s, set) =>
          h.div.children(
            M.ActionIcon(h, { ...(keyed ? { key: "ai" } : {}), loading: s.loading as boolean, onPress: set("n")((s.n as number) + 1) })
              .children("x"),
            h.button.attr("type", "button").on("click", set("loading")(!s.loading)).children("flip")
          ),
        steps: [click("button"), flip("flip"), wait(200), click("button"), key("Enter"), flip("flip"), wait(200), click("button")],
        keep: KEEP
      }))
  }
})

describe("behavior parity: CloseButton", () => {
  it.live("press, Enter and Space", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MCloseButton, { "aria-label": "Close", onClick: () => set("n")((s.n as number) + 1) }),
      port: (M, h, s, set) => M.CloseButton(h, { "aria-label": "Close", onPress: set("n")((s.n as number) + 1) }),
      steps: [...pressAll(), click("svg")],
      keep: KEEP
    }))

  it.live("disabled and data-disabled", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MCloseButton, { disabled: true, onClick: () => set("n")((s.n as number) + 1) }),
          m(MCloseButton, { "data-disabled": true, onClick: (e: any) => e.preventDefault() })
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.CloseButton(h, { disabled: true, onPress: set("n")((s.n as number) + 1) }),
          M.CloseButton(h, { "data-disabled": true, onPress: set("n")(-1) })
        ),
      steps: [click("button"), click("button", 1), key("Enter"), key(" "), key("Tab", { shiftKey: true })],
      keep: KEEP
    }))
})

describe("behavior parity: UnstyledButton", () => {
  it.live("press, Enter, Space; disabled", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MUnstyledButton, { onClick: () => set("n")((s.n as number) + 1) }, "Row"),
          m(MUnstyledButton, { disabled: true, onClick: () => set("n")(-1) }, "Off")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.UnstyledButton(h, { onPress: set("n")((s.n as number) + 1) }).children("Row"),
          M.UnstyledButton(h, { disabled: true, onPress: set("n")(-1) }).children("Off")
        ),
      steps: [...pressAll(), click("button", 1), key("Tab")],
      keep: KEEP
    }))

  it.live("as a link: Enter clicks it, Space doesn't", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MUnstyledButton, { component: "a", href: "#row", onClick: () => set("n")((s.n as number) + 1) }, "Row"),
      port: (M, h, s, set) => M.UnstyledButton(h, { href: "#row", onPress: set("n")((s.n as number) + 1) }).children("Row"),
      steps: [click("a"), key("Enter"), key(" ")],
      keep: KEEP
    }))

  it.live("component div: press only", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MUnstyledButton, { component: "div", onClick: () => set("n")((s.n as number) + 1) }, "Row"),
      port: (M, h, s, set) => M.UnstyledButton(h, { component: "div", onPress: set("n")((s.n as number) + 1) }).children("Row"),
      steps: [click(".mantine-UnstyledButton-root"), key("Enter")],
      keep: KEEP
    }))
})

describe("behavior parity: Burger", () => {
  it.live("press toggles opened", () =>
    behaviorParity({
      initial: { opened: false },
      mantine: (s, set) =>
        m(MBurger, { opened: s.opened, "aria-label": "Toggle navigation", onClick: () => set("opened")(!s.opened) }),
      port: (M, h, s, set) =>
        M.Burger(h, { opened: s.opened as boolean, "aria-label": "Toggle navigation", onPress: set("opened")(!s.opened) }),
      steps: [click("button"), click("button"), key("Enter"), key(" "), click("button > div")],
      keep: KEEP
    }))

  it.live("disabled, with size, color, lineSize and duration", () =>
    behaviorParity({
      initial: { opened: true },
      mantine: (s, set) =>
        m(MBurger, {
          opened: s.opened,
          disabled: true,
          size: "lg",
          lineSize: 3,
          transitionDuration: 500,
          onClick: () => set("opened")(!s.opened)
        }),
      port: (M, h, s, set) =>
        M.Burger(h, {
          opened: s.opened as boolean,
          disabled: true,
          size: "lg",
          lineSize: 3,
          transitionDuration: 500,
          onPress: set("opened")(!s.opened)
        }),
      steps: [click("button"), key("Tab")],
      keep: KEEP
    }))
})

describe("behavior parity: ColorSwatch", () => {
  it.live("as a button: press, Enter, Space", () =>
    behaviorParity({
      initial: { picked: "" },
      mantine: (s, set) =>
        m(
          "div",
          null,
          m(MColorSwatch, { component: "button", type: "button", color: "#ff0000", onClick: () => set("picked")("red") }, s.picked === "red" ? "✓" : ""),
          m(MColorSwatch, { component: "button", type: "button", color: "#0000ff", onClick: () => set("picked")("blue") }, s.picked === "blue" ? "✓" : "")
        ),
      port: (M, h, s, set) =>
        h.div.children(
          M.ColorSwatch(h, { color: "#ff0000", onPress: set("picked")("red") }).children(s.picked === "red" ? "✓" : ""),
          M.ColorSwatch(h, { color: "#0000ff", onPress: set("picked")("blue") }).children(s.picked === "blue" ? "✓" : "")
        ),
      steps: [click("button"), key("Tab"), key("Enter"), key("Tab", { shiftKey: true }), key(" "), click("button > span", 6)],
      keep: KEEP
    }))
})

describe("behavior parity: Toggle", () => {
  it.live("press, Enter and Space flip active (onActiveChange)", () =>
    behaviorParity({
      initial: { active: false },
      mantine: (s, set) => m(MToggle, { active: s.active, onActiveChange: set("active"), "aria-label": "Bold" }, "B"),
      port: (M, h, s, set) => M.Toggle(h, { active: s.active as boolean, onChange: set("active"), "aria-label": "Bold" }).children("B"),
      steps: [...pressAll()],
      keep: KEEP
    }))

  it.live("refused change keeps it as it is", () =>
    behaviorParity({
      initial: { active: true, asked: null },
      mantine: (s, set) => m(MToggle, { active: s.active, onActiveChange: set("asked") }, "B"),
      port: (M, h, s, set) => M.Toggle(h, { active: s.active as boolean, onChange: set("asked") }).children("B"),
      steps: [click("button"), key(" ")],
      keep: KEEP
    }))

  it.live("onClick without onActiveChange", () =>
    behaviorParity({
      initial: { n: 0 },
      mantine: (s, set) => m(MToggle, { onClick: () => set("n")((s.n as number) + 1), active: (s.n as number) % 2 === 1 }, "B"),
      port: (M, h, s, set) =>
        M.Toggle(h, { onPress: set("n")((s.n as number) + 1), active: (s.n as number) % 2 === 1 }).children("B"),
      steps: [click("button"), key("Enter"), key(" ")],
      keep: KEEP
    }))

  it.live("disabled: no change, out of the tab order", () =>
    behaviorParity({
      initial: { active: false },
      mantine: (s, set) =>
        m("div", null, m(MToggle, { active: s.active, onActiveChange: set("active"), disabled: true }, "B"), m(MToggle, { autoWidth: true, active: s.active, onActiveChange: set("active"), tabIndex: 0, variant: "light", color: "red", size: "lg" }, "Italic")),
      port: (M, h, s, set) =>
        h.div.children(
          M.Toggle(h, { active: s.active as boolean, onChange: set("active"), disabled: true }).children("B"),
          M.Toggle(h, { autoWidth: true, active: s.active as boolean, onChange: set("active"), tabIndex: 0, variant: "light", color: "red", size: "lg" }).children("Italic")
        ),
      steps: [click("button"), key("Tab"), key("Enter"), key("Tab", { shiftKey: true }), click("button", 1)],
      keep: KEEP
    }))
})

// ---------------------------------------------------------------------------
// CopyButton: the clipboard is stubbed the same way on both sides.

const written: Array<string> = []
const stubClipboard = (fail = false) =>
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: (value: string) => {
        if (fail) return Promise.reject(new Error("denied"))
        written.push(value)
        return Promise.resolve()
      }
    }
  })

const copyScenario = (timeout: number | undefined, steps: ReadonlyArray<Step>) =>
  behaviorParity({
    initial: {},
    mantine: () =>
      m(MCopyButton, { value: "https://mantine.dev", ...(timeout === undefined ? {} : { timeout }) }, ({ copied, copy }: { copied: boolean; copy: () => void }) =>
        m(MButton, { color: copied ? "teal" : "blue", onClick: copy }, copied ? "Copied" : "Copy")),
    port: (M, h) =>
      CopyButton(h as any, {
        props: { value: "https://mantine.dev", ...(timeout === undefined ? {} : { timeout }) },
        view: (copyButton) =>
          M.Button(h, { color: copyButton.copied ? "teal" : "blue", component: copyButton.copy(h.button) })
            .children(copyButton.copied ? "Copied" : "Copy")
      }),
    steps,
    keep: KEEP
  })

describe("behavior parity: CopyButton", () => {
  it.live("copied after a press, back after the timeout", () =>
    Effect.gen(function*() {
      stubClipboard()
      written.length = 0
      yield* copyScenario(300, [click("button"), wait(100), wait(350)])
      assert.deepStrictEqual(written, ["https://mantine.dev", "https://mantine.dev"])
    }))

  it.live("default timeout is 1000ms", () =>
    Effect.gen(function*() {
      stubClipboard()
      yield* copyScenario(undefined, [key("Enter", { focus: "button" }), wait(700), wait(450)])
    }))

  it.live("a second press restarts the timeout", () =>
    Effect.gen(function*() {
      stubClipboard()
      // Wide margins around the 1000ms timeout: each step also waits for both sides to settle.
      yield* copyScenario(1000, [click("button"), wait(300), key(" "), wait(500), wait(800)])
    }))

  it.live("a failed write stays not copied", () =>
    Effect.gen(function*() {
      stubClipboard(true)
      yield* copyScenario(300, [click("button"), wait(50)])
    }))

  it.live("render prop gets copied state in a plain element", () =>
    Effect.gen(function*() {
      stubClipboard()
      yield* behaviorParity({
        initial: {},
        mantine: () =>
          m(MCopyButton, { value: "x", timeout: 200 }, ({ copied, copy }: { copied: boolean; copy: () => void }) =>
            createElement("button", { type: "button", onClick: copy, "data-copied": copied || undefined }, copied ? "Copied" : "Copy")),
        port: (_M, h) =>
          CopyButton(h as any, {
            props: { value: "x", timeout: 200 },
            view: (copyButton) =>
              copyButton.copy(h.button).attrs({ type: "button", "data-copied": copyButton.copied ? "true" : undefined })
                .children(copyButton.copied ? "Copied" : "Copy")
          }),
        steps: [click("button"), wait(300)]
      })
    }))
})
