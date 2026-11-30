import type { Html } from "@effect/ui/html"
import { Badge, NavLink } from "mantine-effect"
import { CaretRightIcon, GaugeIcon, HeartbeatIcon, HouseIcon, ProhibitIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => [
  NavLink(h, { href: "#required-for-focus", label: "With icon", leftSection: HouseIcon(h, { size: 16 }) }),
  NavLink(h, {
    href: "#required-for-focus",
    label: "With right section",
    leftSection: GaugeIcon(h, { size: 16 }),
    rightSection: CaretRightIcon(h, { size: 12, className: "mantine-rotate-rtl" })
  }),
  NavLink(h, {
    href: "#required-for-focus",
    label: "Disabled",
    leftSection: ProhibitIcon(h, { size: 16 }),
    disabled: true
  }),
  NavLink(h, {
    href: "#required-for-focus",
    label: "With description",
    description: "Additional information",
    leftSection: Badge(h, { size: "xs", color: "red", circle: true }).children("3")
  }),
  NavLink(h, {
    href: "#required-for-focus",
    label: "Active subtle",
    leftSection: HeartbeatIcon(h, { size: 16 }),
    rightSection: CaretRightIcon(h, { size: 12, className: "mantine-rotate-rtl" }),
    variant: "subtle",
    active: true
  }),
  NavLink(h, {
    href: "#required-for-focus",
    label: "Active light",
    leftSection: HeartbeatIcon(h, { size: 16 }),
    rightSection: CaretRightIcon(h, { size: 12, className: "mantine-rotate-rtl" }),
    active: true
  }),
  NavLink(h, {
    href: "#required-for-focus",
    label: "Active filled",
    leftSection: HeartbeatIcon(h, { size: 16 }),
    rightSection: CaretRightIcon(h, { size: 12, className: "mantine-rotate-rtl" }),
    variant: "filled",
    active: true
  })
]

export const meta = { centered: true, maxWidth: 240 }
