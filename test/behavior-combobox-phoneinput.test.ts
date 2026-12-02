// @vitest-environment happy-dom
/**
 * Behavior parity of PhoneInput (see `test/behavior.ts`), over five
 * countries (`onlyCountries`). Both sides report `value` (onChange's raw
 * value), `country` (onCountryChange's iso2) and `opened` (Mantine's
 * open/close notifications; the port's requests).
 */
import { PhoneInput as MPhoneInput } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, blur, clickOutside, focus, hover, key, type State, type Step, type } from "./behavior.ts"
import { mantineOpened, NOT_READONLY, pickOption, pointerClick } from "./behaviorCombobox.ts"
import { comboboxParity } from "./comboboxParity.ts"
import type { ProjectOptions } from "./overlayParity.ts"
import { m } from "./parity.ts"

const onlyCountries = ["us", "gb", "de", "fr", "ca"]

// The kit marks the input wrapper, the dropdown's target, as its group, and
// the country button is its trigger (as `test/phone-input.test.ts`).
const phoneParity: ProjectOptions = {
  ...comboboxParity,
  ignoreRoles: [...(comboboxParity.ignoreRoles ?? []), "group", "combobox", "dialog"],
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-group", "data-combobox-trigger", "data-placeholder"],
  ignoreWhere: (node, attr) =>
    (comboboxParity.ignoreWhere?.(node, attr) ?? false) ||
    // The kit's ARIA on its search input and options (Mantine's `Combobox.Search`
    // and bare `Combobox.Option` write none).
    (node.tag === "input" && node.attrs.type !== "tel" && (attr === "aria-expanded" || attr === "aria-controls" || attr === "aria-activedescendant")) ||
    (attr === "aria-selected" && node.attrs["data-combobox-option"] !== undefined)
}
// The country button is the kit's trigger, whose `aria-haspopup` is the
// kit's `dialog` and whose `aria-controls` points at its popup; the field's
// `aria-controls` and `aria-activedescendant` point into Mantine's list ids
// (kit-owned ids, a declared divergence).
const STATES = ARIA_STATES.filter((name) => !["aria-haspopup", "aria-controls", "aria-activedescendant"].includes(name))

const phone = (
  props: Record<string, unknown>,
  steps: ReadonlyArray<Step>,
  options: { readonly value?: string; readonly keep?: ReadonlyArray<string> } = {}
) => {
  const initial: State = { value: options.value ?? "", opened: false }
  const opened = mantineOpened()
  return behaviorParity({
    initial,
    mantine: (s, set) =>
      m(MPhoneInput, {
        label: "Phone",
        onlyCountries,
        ...props,
        value: s.value,
        onChange: set("value"),
        onCountryChange: (country: { iso2: string } | null) => set("country")(country?.iso2 ?? null),
        dropdownOpened: s.opened,
        onDropdownOpen: opened.open(set),
        onDropdownClose: opened.close(set),
        comboboxProps: { withinPortal: false }
      }),
    port: (M, h, s, set) =>
      M.PhoneInput(h, {
        label: "Phone",
        onlyCountries,
        ...(props as any),
        value: s.value as string,
        onChange: set("value"),
        onCountryChange: (country: { iso2: string } | null) => set("country")(country?.iso2 ?? null),
        dropdownOpened: s.opened as boolean,
        onDropdownOpen: set("opened")(true),
        onDropdownClose: set("opened")(false),
        comboboxProps: { withinPortal: false }
      }),
    steps,
    project: phoneParity,
    keep: options.keep ?? STATES
  })
}

const input = ".mantine-PhoneInput-input"
const button = pointerClick(".mantine-PhoneInput-countryButton")

describe("PhoneInput behavior", () => {
  describe("typing", () => {
    it.live("digits format for the default country", () => phone({ defaultCountry: "us" }, [focus(input), type("2025550123")]))
    it.live("a dial code detects the country", () => phone({}, [focus(input), type("+4420")]))
    it.live("a lone plus", () => phone({}, [focus(input), type("+")]))
    it.live("an area code detects Canada", () => phone({ defaultCountry: "us" }, [focus(input), type("+1416")]))
    it.live("the mask clamps extra digits", () => phone({ defaultCountry: "de" }, [focus(input), type("301234567890123456")]))
    it.live("a national prefix is stripped", () => phone({ defaultCountry: "gb" }, [focus(input), type("020")]))
    it.live("nationalPrefixBehavior preserve", () => phone({ defaultCountry: "gb", nationalPrefixBehavior: "preserve" }, [focus(input), type("020")]))
    it.live("Backspace skips the formatting", () => phone({ defaultCountry: "us" }, [focus(input), key("Backspace"), key("Backspace")], { value: "+1202555" }))
    it.live("not international", () => phone({ defaultCountry: "fr", international: false }, [focus(input), type("612")]))
    it.live("withExtension", () => phone({ defaultCountry: "us", withExtension: true }, [focus(input), type("x12")], { value: "+12025550123" }))
    it.live("withCountryAutoDetect false keeps the picked country", () =>
      phone({ defaultCountry: "us", withCountryAutoDetect: false }, [focus(input), type("1416")]))
  })

  describe("the country list", () => {
    it.live("the button opens it on the search", () => phone({ defaultCountry: "us" }, [button]))
    it.live("a second press closes it", () => phone({ defaultCountry: "us" }, [button, button]))
    it.live("picking a country rewrites the dial code and focuses the field", () =>
      phone({ defaultCountry: "us" }, [button, pickOption("Germany+49")], { value: "+1202" }))
    it.live("the search filters; arrows and Enter pick", () =>
      phone({ defaultCountry: "us" }, [button, type("fra"), key("ArrowDown"), key("Enter")]))
    it.live("typing selects the first match", () => phone({ defaultCountry: "us" }, [button, type("can"), key("Enter")]))
    it.live("Escape closes", () => phone({ defaultCountry: "us" }, [button, key("Escape")]))
    it.live("a press outside closes", () => phone({ defaultCountry: "us" }, [button, clickOutside()]))
    it.live("nothing found", () => phone({ nothingFoundMessage: "None" }, [button, type("zz")]))
    it.live("preferredCountries come first", () => phone({ preferredCountries: ["fr"] }, [button, key("ArrowDown"), key("Enter")]))
    it.live("hovering a country doesn't move the highlight", () =>
      phone({}, [button, key("ArrowDown"), hover("[data-combobox-option]", 3), key("Enter")]))
    it.live("not searchable: the button keeps focus; arrows in the field", () =>
      phone({ searchable: false, defaultCountry: "us" }, [button, focus(input), key("ArrowDown"), key("ArrowDown"), key("Enter")]))
    it.live("blur of the search", () => phone({ defaultCountry: "us" }, [button, blur()]))
  })

  describe("states", () => {
    it.live("disabled", () => phone({ disabled: true, defaultCountry: "us" }, [button, focus(input), type("1")]))
    it.live("readOnly", () =>
      phone({ readOnly: true }, [button, focus(input), type("1"), key("Backspace")], {
        value: "+12025550123",
        keep: STATES.filter((name) => NOT_READONLY.includes(name))
      }))
  })
})
