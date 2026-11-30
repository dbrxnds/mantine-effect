---
title: PhoneInput
description: International phone number input with country selector
group: Inputs
props: PhoneInput
styles: PhoneInput
upstream: core/phone-input
source: components/PhoneInput.ts
---

## Usage

`PhoneInput` provides an international phone number input with country selector
and formatting masks.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The value and whether the country list is open are the caller's: every demo keeps `value` and
the dropdown's state in its Model, with `onChange`, `onDropdownOpen` and `onDropdownClose`
mapped to messages. The selected country, the search text and Mantine's typing state live
inside `PhoneInput`. `renderFlag` is a view function `(h, country) => …` with a builder of its
own.
:::

## Input features

::InputFeatures{component="PhoneInput" element="input"}

::Demo{id="configurator"}

## Loading state

Set the `loading` option to display a loading indicator in the input:

::Demo{id="loading"}

## Controlled

Use `value` and `onChange` options to control the input value. The `onChange` function
receives the raw value and a details object containing the formatted value and country data.

::Demo{id="controlled"}

## Phone extensions

Set `withExtension` to allow extensions separated by `x`, for example `+12025551234x1234`.
The extension is included in `value` and available separately as `details.extension` in `onChange`.
With this option, `details.extension` is an empty string when no extension digits are entered:

::Demo{id="extension"}

## Preferred countries

Use the `preferredCountries` option to pin countries to the top of the dropdown.

::Demo{id="preferred-countries"}

## Filter countries

Use `onlyCountries` to show only specific countries or `excludeCountries` to hide specific countries.

::Demo{id="only-countries"}

::Demo{id="exclude-countries"}

## Custom flags

Use the `renderFlag` option to render custom flag elements, for example emoji flags.
The function receives a builder and the country data and should return a view node.

::Demo{id="emoji-flag"}

## Searchable

Country dropdown search is enabled by default. Set `searchable: false` to disable it.

::Demo{id="searchable"}

## Country auto-detection

Set `withCountryAutoDetect` to automatically detect and switch the country when the user
types a dial code. For example, typing `+44` will switch to United Kingdom.
Without the option, the country still changes when a number starting with `+` and another dial code is typed or pasted.
Area codes, for example `+1 204` for Canada, are detected only with the option:

::Demo{id="country-auto-detect"}

## Shared dial codes

Countries sharing a dial code are selected by area code and priority by default.
Use `resolveCountry` to choose one by ISO2 code, or return `undefined` to keep the default:

```ts
PhoneInput(h, {
  defaultCountry: "ru",
  withCountryAutoDetect: true,
  resolveCountry: (value, countries) =>
    value.startsWith("+77") && countries.some((country) => country.iso2 === "kz") ? "kz" : undefined,
  value: model.phone,
  onChange: (phone) => Msg.UpdatedPhone({ phone })
})
```

## National prefixes

`PhoneInput` removes known trunk prefixes from pasted national numbers. For example, pasting
`8 999 123-45-67` with Russia selected produces `+79991234567`. Clearing the input emits `''`.

In an empty international input, a typed leading trunk prefix is also removed.
Typing an explicit dial code, such as `+7`, preserves the national digits that follow in both `"auto"` and `"strip"` modes.

Ambiguous digits typed after a prefilled dial code are preserved by default. Set `nationalPrefixBehavior: "strip"`
when users should enter numbers in national form, or `"preserve"` to disable prefix removal.

With `"strip"`, unprefixed numbers use the selected country. Include `+` to enter another country's dial code:

```ts
PhoneInput(h, {
  defaultCountry: "ru",
  nationalPrefixBehavior: "strip",
  value: model.phone,
  onChange: (phone) => Msg.UpdatedPhone({ phone })
})
```

## Localization

Use `renderCountryOption` to customize how countries are displayed in the dropdown.
This can be used to translate country names to a different language.

`getCountryLabel` returns the translated name of a country. It is used as the
country button label for screen readers and in the dropdown search, so users
can search by translated names. `searchPlaceholder` and `selectCountryLabel`
translate the search input placeholder and the button label shown before a
country is selected:

::Demo{id="localization"}

## Dropdown position

::Demo{id="dropdown-position"}

## Use within Popover

Mantine renders the country list in a portal, so inside `Popover` or another overlay it needs
`comboboxProps={{ withinPortal: false }}`.
Pressing `Escape` while the country list is open closes both the list and the `Popover`.
Set `closeOnEscape: false` on the `Popover` to keep it open. The country list still closes on `Escape`:

::Demo{id="within-popover"}

:::Note{tone="port" title="Effect UI"}
Popups render in the top layer, so there is no `withinPortal`: `PhoneInput` works inside a
`Popover` as it is.
:::

## Disabled state

::Demo{id="disabled"}

## Read only

::Demo{id="read-only"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="PhoneInput"}

::Demo{id="styles-api"}

::GetElementRef{component="PhoneInput" refType="input"}

::InputAccessibility{component="PhoneInput"}
