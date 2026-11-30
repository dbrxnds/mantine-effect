// @vitest-environment happy-dom
import { PhoneInput as MPhoneInput } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import {
  buildRawValue,
  clampToMask,
  filterCountries,
  formatPhoneNumber,
  getCountries,
  guessCountry,
  parsePhoneValue,
  PHONE_COUNTRIES,
  PhoneInput
} from "../src/components/PhoneInput.ts"
import { comboboxParity } from "./comboboxParity.ts"
import { expectOverlayParity } from "./overlayParity.ts"
import { m } from "./parity.ts"

const noop = () => {}
const base = { comboboxProps: { withinPortal: false } }
// The kit marks the input wrapper, the dropdown's target, as its group.
const phoneParity = {
  ...comboboxParity,
  // The country button is the kit's trigger (`role="combobox"`).
  ignoreRoles: [...(comboboxParity.ignoreRoles ?? []), "group", "combobox", "dialog"],
  ignoreData: [...(comboboxParity.ignoreData ?? []), "data-combobox-group", "data-combobox-trigger", "data-placeholder"]
}
const country = (iso2: string) => PHONE_COUNTRIES.find((c) => c.iso2 === iso2)!

describe("PhoneInput parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["label description", { label: "Phone", description: "Mobile" }],
    ["error required", { label: "Phone", error: "Invalid", required: true }],
    ["boolean error", { error: true }],
    ["default country", { defaultCountry: "us" }],
    ["value detects the country", { value: "+12025550123", onChange: noop }],
    ["value with area code", { value: "+14165550123", onChange: noop }],
    ["national display", { value: "+442071234567", international: false, onChange: noop }],
    ["extension", { value: "+12025550123x42", withExtension: true, onChange: noop }],
    ["chevron", { withChevron: true, defaultCountry: "gb" }],
    ["sizes", { size: "lg", radius: "xl", defaultCountry: "de" }],
    ["xs", { size: "xs" }],
    ["disabled", { disabled: true, defaultCountry: "fr" }],
    ["read only", { readOnly: true, value: "+33123456789", onChange: noop }],
    ["filled variant", { variant: "filled" }],
    ["style props", { mt: "md", className: "ph" }],
    ["placeholder name", { placeholder: "Phone", name: "phone" }],
    ["select country label", { selectCountryLabel: "Pick a country" }],
    ["country label", { defaultCountry: "us", getCountryLabel: (c: { name: string }) => `${c.name}!` }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectOverlayParity(
        (h) => PhoneInput(h, { id: "p", ...(props as any) }),
        m(MPhoneInput, { id: "p", ...base, ...props }),
        phoneParity
      ))
  }
  it.effect("open dropdown: search, preferred countries, divider, options", () =>
    expectOverlayParity(
      (h) =>
        PhoneInput(h, {
          id: "p",
          dropdownOpened: true,
          onlyCountries: ["gb", "us", "de"],
          preferredCountries: ["us"],
          defaultCountry: "de"
        }),
      m(MPhoneInput, {
        id: "p",
        ...base,
        dropdownOpened: true,
        onlyCountries: ["gb", "us", "de"],
        preferredCountries: ["us"],
        defaultCountry: "de"
      }),
      phoneParity
    ))
  it.effect("open dropdown, not searchable, with flags", () =>
    expectOverlayParity(
      (h) =>
        PhoneInput(h, {
          id: "p",
          dropdownOpened: true,
          searchable: false,
          onlyCountries: ["fr", "it"],
          renderFlag: (fh, c) => fh.i(c?.iso2 ?? "none")
        }),
      m(MPhoneInput, {
        id: "p",
        ...base,
        dropdownOpened: true,
        searchable: false,
        onlyCountries: ["fr", "it"],
        renderFlag: (c: any) => m("i", null, c?.iso2 ?? "none")
      }),
      phoneParity
    ))
  it.effect("flag", () =>
    expectOverlayParity(
      (h) => PhoneInput(h, { id: "p", defaultCountry: "us", renderFlag: (fh, c) => fh.i(c?.iso2 ?? "none") }),
      m(MPhoneInput, { id: "p", ...base, defaultCountry: "us", renderFlag: (c: any) => m("i", null, c?.iso2 ?? "none") }),
      phoneParity
    ))
})

describe("PhoneInput helpers", () => {
  it("formats, clamps, guesses and builds as Mantine", () => {
    assert.strictEqual(formatPhoneNumber("+12025550123", country("us")), "+1 (202) 555-0123")
    assert.strictEqual(formatPhoneNumber("+1202", country("us")), "+1 (202")
    assert.strictEqual(formatPhoneNumber("+44", country("us")), "+44")
    assert.strictEqual(clampToMask("+120255501239999", country("us")), "+12025550123")
    assert.strictEqual(guessCountry("+1416", PHONE_COUNTRIES)?.iso2, "ca")
    assert.strictEqual(guessCountry("+1202", PHONE_COUNTRIES)?.iso2, "us")
    assert.strictEqual(guessCountry("+7", PHONE_COUNTRIES)?.iso2, "ru")
    assert.strictEqual(guessCountry("", PHONE_COUNTRIES, "de")?.iso2, "de")
    assert.deepStrictEqual(parsePhoneValue("+1202 x12", true), { phoneNumber: "+1202", extension: "12" })
    assert.strictEqual(
      buildRawValue("07911123456", { canAutoDetect: false, international: true, selectedCountry: country("gb"), preferSelectedCountry: true }),
      "+447911123456"
    )
    const { countries, preferredList } = getCountries(PHONE_COUNTRIES, { onlyCountries: ["gb", "us"], preferredCountries: ["us"] })
    assert.deepStrictEqual(countries.map((c) => c.iso2), ["gb", "us"])
    assert.deepStrictEqual(preferredList.map((c) => c.iso2), ["us"])
    assert.include(filterCountries(PHONE_COUNTRIES, "+44").map((c) => c.iso2), "gb")
    assert.deepStrictEqual(filterCountries(PHONE_COUNTRIES, "GB").map((c) => c.iso2), ["gb"])
  })
})

const PhoneMessage = UiSchema.TaggedEnum({
  UpdatedPhone: { value: Schema.String, formatted: Schema.String, country: Schema.String },
  ChangedPhoneCountry: { iso2: Schema.String },
  RequestedOpenCountries: {},
  RequestedCloseCountries: {}
})
const PhoneForm = Html.component({
  name: "PhoneForm",
  model: Schema.Struct({ phone: Schema.String, log: Schema.String, open: Schema.Boolean, country: Schema.String }),
  message: PhoneMessage
}).make({
  init: () => ({ phone: "", log: "", open: false, country: "" }),
  update: ($, message) =>
    PhoneMessage.match(message, {
      UpdatedPhone: ({ value, formatted, country }) => ({ ...$.model, phone: value, log: `${value}|${formatted}|${country}` }),
      ChangedPhoneCountry: ({ iso2 }) => ({ ...$.model, country: iso2 }),
      RequestedOpenCountries: () => ({ ...$.model, open: true }),
      RequestedCloseCountries: () => ({ ...$.model, open: false })
    }),
  view: (h, model) =>
    h.div.children(
      PhoneInput(h, {
        id: "phone",
        label: "Phone",
        defaultCountry: "us",
        value: model.phone,
        dropdownOpened: model.open,
        onDropdownOpen: PhoneMessage.RequestedOpenCountries(),
        onDropdownClose: PhoneMessage.RequestedCloseCountries(),
        onChange: (value, { formattedValue, country }) =>
          PhoneMessage.UpdatedPhone({ value, formatted: formattedValue, country: country?.iso2 ?? "" }),
        onCountryChange: (country) => PhoneMessage.ChangedPhoneCountry({ iso2: country.iso2 })
      }),
      h.output.children(`${model.log};${model.country}`)
    )
})
const field = HtmlLocator.label("Phone")
const out = Locator.tag("output")

// Picking a country focuses the field (HtmlCommand.Focus): a host that does nothing.
const NoopHtmlHost = Layer.succeed(Html.Host, {
  focus: () => {},
  blur: () => {},
  scrollIntoView: () => {},
  measure: () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
  select: () => {},
  requestSubmit: () => false,
  showPicker: () => false
} as any)

it.layer(Layer.mergeAll(TestHost.layer(), NoopHtmlHost), { buildPerTest: true })("PhoneInput behaviour", (it) => {
  it.effect("typing formats for the country, detects another one, and strips a national prefix", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(PhoneForm, {})
      yield* play.type(field, "2025550123")
      yield* play.expect(out).toHaveText("+12025550123|+1 (202) 555-0123|us;")
      yield* play.expect(field).toHaveValue("+1 (202) 555-0123")
      yield* play.type(field, "+447911123456")
      yield* play.expect(field).toHaveValue("+44 7911 123456")
      yield* play.expect(out).toHaveText("+447911123456|+44 7911 123456|gb;gb")
      yield* play.type(field, "")
      yield* play.expect(out).toHaveText("||gb;gb")
      // A national number with its trunk prefix, for the selected country.
      yield* play.type(field, "07911123456")
      yield* play.expect(field).toHaveValue("+44 7911 123456")
      yield* play.expect(out).toHaveText("+447911123456|+44 7911 123456|gb;gb")
    }))

  it.effect("picking a country rewrites the dial code and closes the list", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(PhoneForm, {})
      yield* play.type(field, "2025550123")
      yield* play.click(HtmlLocator.role("combobox", { name: "United States" }))
      yield* play.click(HtmlLocator.role("option", { name: /Germany/ }))
      yield* play.expect(out).toHaveText("+492025550123|+49 2025 550123|de;de")
      yield* play.expect(HtmlLocator.role("combobox", { name: "Germany" })).toExist()
    }))
})
