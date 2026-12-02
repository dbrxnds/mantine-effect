// @vitest-environment happy-dom
import { NavLink as MNavLink } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, clickText, focus, key, type Scenario } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

// Mantine's env="test" leaves a closed kept Collapse out (no <Activity>),
// where the port (and Mantine in a browser) keeps it hidden: the scenarios
// use keepMounted: false, which both drop. See Collapse.ts.
interface NavLinkCase {
  readonly props?: Record<string, unknown>
  readonly nested?: boolean
  readonly steps: Scenario["steps"]
}

const navLinkScenario = ({ props = {}, nested = false, steps }: NavLinkCase): Scenario => ({
  initial: { opened: false, inner: false },
  mantine: (s, set) =>
    m(
      MNavLink,
      {
        label: "Settings",
        href: "#settings",
        keepMounted: false,
        ...props,
        opened: s.opened,
        onChange: set("opened"),
        onClick: () => set("clicked")("Settings")
      },
      m(MNavLink, { label: "Security", href: "#security", onClick: () => set("clicked")("Security") }),
      nested
        ? m(
          MNavLink,
          { label: "Advanced", href: "#advanced", keepMounted: false, opened: s.inner, onChange: set("inner"), onClick: () => set("clicked")("Advanced") },
          m(MNavLink, { label: "Danger zone", href: "#danger" })
        )
        : null
    ),
  port: (M, h, s, set) =>
    M.NavLink(h, {
      label: "Settings",
      href: "#settings",
      keepMounted: false,
      ...props,
      opened: s.opened as boolean,
      onChange: set("opened"),
      onClick: set("clicked")("Settings"),
      children: [
        M.NavLink(h, { label: "Security", href: "#security", onClick: set("clicked")("Security") }),
        nested &&
        M.NavLink(h, {
          label: "Advanced",
          href: "#advanced",
          keepMounted: false,
          opened: s.inner as boolean,
          onChange: set("inner"),
          onClick: set("clicked")("Advanced"),
          children: [M.NavLink(h, { label: "Danger zone", href: "#danger" })]
        })
      ]
    } as any),
  steps: styled(["display"], steps),
  keep: [...ARIA_STATES, "aria-controls", "href"]
})

describe("behavior parity: NavLink", () => {
  it.live("a click on a parent reports onClick, then toggles", () =>
    behaviorParity(navLinkScenario({ steps: [clickText("Settings", "span"), clickText("Security", "span"), click("a"), click("a")] })))

  it.live("Space and Enter toggle a focused parent", () =>
    behaviorParity(navLinkScenario({ steps: [focus("a"), key(" ", { code: "Space" }), key(" ", { code: "Space" }), key("Enter"), key("Tab"), key(" ", { code: "Space" })] })))

  it.live("nested parents toggle on their own", () =>
    behaviorParity(navLinkScenario({
      nested: true,
      steps: [clickText("Settings", "span"), clickText("Advanced", "span"), clickText("Danger zone", "span"), clickText("Advanced", "span"), clickText("Settings", "span")]
    })))

  it.live("disableRightSectionRotation, custom right section, active", () =>
    behaviorParity(navLinkScenario({
      props: { disableRightSectionRotation: true, active: true, description: "Account", variant: "filled" },
      steps: [clickText("Settings", "span"), clickText("Settings", "span")]
    })))

  it.live("a disabled parent still toggles (Mantine only styles it)", () =>
    behaviorParity(navLinkScenario({ props: { disabled: true }, steps: [clickText("Settings", "span")] })))

  it.live("a leaf reports onClick only; Space does nothing", () =>
    behaviorParity({
      initial: {},
      mantine: (_s, set) => m(MNavLink, { label: "Home", href: "#home", onClick: () => set("clicked")("Home") }),
      port: (M, h, _s, set) => M.NavLink(h, { label: "Home", href: "#home", onClick: set("clicked")("Home") }),
      steps: [clickText("Home", "span"), key(" ", { code: "Space" }), key("Enter")],
      keep: [...ARIA_STATES, "href"]
    }))
})
