/**
 * PhoneInput — Mantine `PhoneInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/PhoneInput` (Mantine 9) and its
 * helpers (`format-phone-number`, `build-raw-value`, `guess-country`,
 * `get-countries`, `parse-phone-value`, `phone-data`). Same DOM
 * (`InputBase` with a `type="tel"` field and, in the left section, the
 * country button: `UnstyledButton` with the flag or ISO code and an optional
 * `ComboboxChevron`), classes, ids and CSS variables; the country list is a
 * `Combobox` dropdown with a search field and the preferred countries first.
 *
 * The value is controlled: `value` is the raw number (`"+12025550123"`, with
 * `x123` for an extension), and `onChange(value, { formattedValue, country,
 * extension })` reports each change, as Mantine's. The field shows it
 * formatted for the selected country (`+1 (202) 555-0123`, or without the
 * dial code when `international` is `false`). Typing detects the country
 * from the dial code and area codes, strips a typed national prefix
 * (`nationalPrefixBehavior`), and clamps to the country's mask, as
 * Mantine's `handleInputChange`; picking a country rewrites the dial code.
 * `onCountryChange(country)` reports each country change. The country
 * button toggles the list and focuses its search (the field without
 * `searchable`); the field walks the open list with the arrows, Enter
 * picks, Escape closes (in the search, focus returns to the button), and a
 * pick focuses the field.
 *
 *   PhoneInput(h, { label: "Phone", defaultCountry: "us", value: model.phone,
 *     onChange: (phone) => Msg.UpdatedPhone({ phone }),
 *     dropdownOpened: model.countriesOpen,
 *     onDropdownOpen: Msg.RequestedOpenCountries(), onDropdownClose: Msg.RequestedCloseCountries() })
 *
 * The selected country, the search text and Mantine's typing refs (a
 * country picked by hand, a consumed or ambiguous national prefix, a typed
 * dial code) are interaction state the caller wouldn't store: they live in
 * the Model of `PhoneInputControl`, a small component keyed by the field's
 * id. Rich `label`, `description`, `error`, `success`, `rightSection` and
 * `nothingFoundMessage` content goes through its slots, so their handlers
 * send the caller's messages.
 *
 * Declared divergences:
 * - State ownership (1): no `defaultValue` or `ref`; `dropdownOpened` is the
 *   caller's, with `onDropdownOpen`/`onDropdownClose` (as `Select`).
 * - Composition (2): `renderFlag` and `renderCountryOption` are view
 *   closures given the country; content props are the component's slots.
 * - Popups use the top layer (3): the dropdown is the kit's popup
 *   (`Combobox`), which owns its ARIA, ids, keyboard and the country
 *   button's trigger attributes (`aria-haspopup`, `aria-expanded`).
 * Those of `Input.ts` too.
 */
import { Command, Mount, Subscription, UiSchema, type View } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { PhoneInputClasses } from "../core/classes.ts"
import { applyBox, createStyles, type StylesApiProps, useProps } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  Combobox,
  ComboboxChevron,
  type ComboboxDropdownProps,
  ComboboxDropdown,
  ComboboxDropdownTarget,
  ComboboxEmpty,
  ComboboxOption,
  ComboboxOptions,
  ComboboxSearch,
  ComboboxTarget
} from "./Combobox.ts"
import {
  deriveInputId,
  type InputBaseOptions,
  type InputBaseSelector,
  present,
  renderInputBase,
  textFieldAttrs,
  useInputProps
} from "./Input.ts"
import { ScrollAreaAutosize } from "./ScrollArea.ts"
import { unstyledButtonStyles } from "./UnstyledButton.ts"

export type PhoneInputSelector =
  | InputBaseSelector
  | "countryButton"
  | "countryButtonFlag"
  | "countryButtonCode"
  | "countryOption"
  | "optionName"
  | "optionDialCode"
  | "divider"
  | "dropdown"
  | "options"
  | "option"
  | "search"
  | "empty"

/** A country of Mantine's phone data. */
export interface PhoneCountry {
  readonly name: string
  readonly iso2: string
  readonly dialCode: string
  /** The national number's mask: `.` is a digit. */
  readonly format: string
  readonly priority: number
  readonly areaCodes: ReadonlyArray<string> | null
  readonly nationalPrefix?: string | undefined
}

export interface PhoneInputChangeDetails {
  readonly formattedValue: string
  readonly country: PhoneCountry | null
  /** With `withExtension`: the extension's digits. */
  readonly extension?: string | undefined
}

export interface PhoneInputOptions<Msg> extends
  Omit<
    InputBaseOptions<Msg>,
    | "value"
    | "onChange"
    | "component"
    | "children"
    | "type"
    | "leftSection"
    | "leftSectionWidth"
    | "leftSectionPointerEvents"
    | "classNames"
    | "styles"
    | "attributes"
    | "vars"
  >
{
  readonly classNames?: Partial<Record<PhoneInputSelector, string>> | undefined
  readonly styles?: Partial<Record<PhoneInputSelector, Html.Style>> | undefined
  readonly attributes?: StylesApiProps<PhoneInputSelector>["attributes"]
  readonly vars?: StylesApiProps<PhoneInputSelector>["vars"]
  /** The raw number, `"+12025550123"` (`x123` for an extension). */
  readonly value?: string | undefined
  readonly onChange?: ((value: string, details: PhoneInputChangeDetails) => NoInfer<Msg> | undefined) | undefined
  /** The country before the value names one (ISO 3166-1 alpha-2). */
  readonly defaultCountry?: string | undefined
  readonly preferredCountries?: ReadonlyArray<string> | undefined
  readonly onlyCountries?: ReadonlyArray<string> | undefined
  readonly excludeCountries?: ReadonlyArray<string> | undefined
  readonly onCountryChange?: ((country: PhoneCountry) => NoInfer<Msg> | undefined) | undefined
  /** Picks among countries sharing a dial code. */
  readonly resolveCountry?: ((phoneNumber: string, candidates: ReadonlyArray<PhoneCountry>) => string | undefined) | undefined
  /** The country list has a search field. Default `true`. */
  readonly searchable?: boolean | undefined
  /** Shows the dial code in the field. Default `true`. */
  readonly international?: boolean | undefined
  /** Takes an extension after `x`. */
  readonly withExtension?: boolean | undefined
  /** Detects the country from typed digits even after one was picked. */
  readonly withCountryAutoDetect?: boolean | undefined
  /** Default `"auto"`. */
  readonly nationalPrefixBehavior?: "auto" | "strip" | "preserve" | undefined
  /** Draws a flag in the button and the options (no handlers: it gets a builder of its own). */
  readonly renderFlag?: ((h: Html.H<never>, country: PhoneCountry | null) => View.Input<never>) | undefined
  /** Replaces an option's content. */
  readonly renderCountryOption?: ((h: Html.H<never>, country: PhoneCountry) => View.Input<never>) | undefined
  /** Default `250`. */
  readonly maxDropdownHeight?: number | string | undefined
  /** Whether the country list is open. The caller owns it. */
  readonly dropdownOpened?: boolean | undefined
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  /** A chevron in the country button. */
  readonly withChevron?: boolean | undefined
  readonly nothingFoundMessage?: string | undefined
  /** Default `"Search countries"`. */
  readonly searchPlaceholder?: string | undefined
  /** The button's label before a country is selected. Default `"Select country"`. */
  readonly selectCountryLabel?: string | undefined
  /** A country's label in the button and the search. */
  readonly getCountryLabel?: ((country: PhoneCountry) => string) | undefined
}

// ---------------------------------------------------------------------------
// Mantine's phone data and helpers
// ---------------------------------------------------------------------------

type RawCountry = readonly [string, string, string, (string | null)?, (number | null)?, (ReadonlyArray<string> | null)?, (string | null)?]

const RAW_COUNTRIES: ReadonlyArray<RawCountry> = [
  ["Afghanistan","af","93"],
  ["Albania","al","355"],
  ["Algeria","dz","213"],
  ["Andorra","ad","376"],
  ["Angola","ao","244"],
  ["Antigua and Barbuda","ag","1268"],
  ["Argentina","ar","54","(..) ........",0,["11","221","223","261","264","2652","280","2905","291","2920","2966","299","341","342","343","351","376","379","381","3833","385","387","388"]],
  ["Armenia","am","374",".. ......"],
  ["Aruba","aw","297"],
  ["Australia","au","61","(..) .... ....",0,["2","3","4","7","8","02","03","04","07","08"]],
  ["Austria","at","43"],
  ["Azerbaijan","az","994","(..) ... .. .."],
  ["Bahamas","bs","1242"],
  ["Bahrain","bh","973"],
  ["Bangladesh","bd","880"],
  ["Barbados","bb","1246"],
  ["Belarus","by","375","(..) ... .. .."],
  ["Belgium","be","32","... .. .. .."],
  ["Belize","bz","501"],
  ["Benin","bj","229"],
  ["Bhutan","bt","975"],
  ["Bolivia","bo","591"],
  ["Bosnia and Herzegovina","ba","387"],
  ["Botswana","bw","267"],
  ["Brazil","br","55","(..) ........."],
  ["British Indian Ocean Territory","io","246"],
  ["Brunei","bn","673"],
  ["Bulgaria","bg","359"],
  ["Burkina Faso","bf","226"],
  ["Burundi","bi","257"],
  ["Cambodia","kh","855"],
  ["Cameroon","cm","237"],
  ["Canada","ca","1","(...) ...-....",1,["204","226","236","249","250","289","306","343","365","387","403","416","418","431","437","438","450","506","514","519","548","579","581","587","604","613","639","647","672","705","709","742","778","780","782","807","819","825","867","873","902","905"]],
  ["Cape Verde","cv","238"],
  ["Caribbean Netherlands","bq","599","",1],
  ["Central African Republic","cf","236"],
  ["Chad","td","235"],
  ["Chile","cl","56"],
  ["China","cn","86","..-........."],
  ["Colombia","co","57","... ... ...."],
  ["Comoros","km","269"],
  ["Congo","cd","243"],
  ["Congo","cg","242"],
  ["Costa Rica","cr","506","....-...."],
  ["Côte d'Ivoire","ci","225",".. .. .. .."],
  ["Croatia","hr","385"],
  ["Cuba","cu","53"],
  ["Curaçao","cw","599","",0],
  ["Cyprus","cy","357",".. ......"],
  ["Czech Republic","cz","420","... ... ..."],
  ["Denmark","dk","45",".. .. .. .."],
  ["Djibouti","dj","253"],
  ["Dominica","dm","1767"],
  ["Dominican Republic","do","1","",2,["809","829","849"]],
  ["Ecuador","ec","593"],
  ["Egypt","eg","20"],
  ["El Salvador","sv","503","....-...."],
  ["Equatorial Guinea","gq","240"],
  ["Eritrea","er","291"],
  ["Estonia","ee","372",".... ......"],
  ["Ethiopia","et","251"],
  ["Fiji","fj","679"],
  ["Finland","fi","358",".. ... .. .."],
  ["France","fr","33",". .. .. .. ..",0,null,"0"],
  ["French Guiana","gf","594"],
  ["French Polynesia","pf","689"],
  ["Gabon","ga","241"],
  ["Gambia","gm","220"],
  ["Georgia","ge","995"],
  ["Germany","de","49",".... ........",0,null,"0"],
  ["Ghana","gh","233"],
  ["Greece","gr","30"],
  ["Grenada","gd","1473"],
  ["Guadeloupe","gp","590","",0],
  ["Guam","gu","1671"],
  ["Guatemala","gt","502","....-...."],
  ["Guinea","gn","224"],
  ["Guinea-Bissau","gw","245"],
  ["Guyana","gy","592"],
  ["Haiti","ht","509","....-...."],
  ["Honduras","hn","504"],
  ["Hong Kong","hk","852",".... ...."],
  ["Hungary","hu","36"],
  ["Iceland","is","354","... ...."],
  ["India","in","91",".....-....."],
  ["Indonesia","id","62"],
  ["Iran","ir","98","... ... ...."],
  ["Iraq","iq","964"],
  ["Ireland","ie","353",".. ......."],
  ["Israel","il","972","... ... ...."],
  ["Italy","it","39","... .......",0],
  ["Jamaica","jm","1876"],
  ["Japan","jp","81",".. .... ...."],
  ["Jordan","jo","962"],
  ["Kazakhstan","kz","7","... ...-..-..",1,["7"],"8"],
  ["Kenya","ke","254"],
  ["Kiribati","ki","686"],
  ["Kosovo","xk","383"],
  ["Kuwait","kw","965"],
  ["Kyrgyzstan","kg","996","... ... ..."],
  ["Laos","la","856"],
  ["Latvia","lv","371",".. ... ..."],
  ["Lebanon","lb","961"],
  ["Lesotho","ls","266"],
  ["Liberia","lr","231"],
  ["Libya","ly","218"],
  ["Liechtenstein","li","423"],
  ["Lithuania","lt","370"],
  ["Luxembourg","lu","352"],
  ["Macau","mo","853"],
  ["Macedonia","mk","389"],
  ["Madagascar","mg","261"],
  ["Malawi","mw","265"],
  ["Malaysia","my","60","..-....-...."],
  ["Maldives","mv","960"],
  ["Mali","ml","223"],
  ["Malta","mt","356"],
  ["Marshall Islands","mh","692"],
  ["Martinique","mq","596"],
  ["Mauritania","mr","222"],
  ["Mauritius","mu","230"],
  ["Mexico","mx","52","... ... ....",0,["55","81","33","656","664","998","774","229"]],
  ["Micronesia","fm","691"],
  ["Moldova","md","373","(..) ..-..-.."],
  ["Monaco","mc","377"],
  ["Mongolia","mn","976"],
  ["Montenegro","me","382"],
  ["Morocco","ma","212"],
  ["Mozambique","mz","258"],
  ["Myanmar","mm","95"],
  ["Namibia","na","264"],
  ["Nauru","nr","674"],
  ["Nepal","np","977"],
  ["Netherlands","nl","31",".. ........"],
  ["New Caledonia","nc","687"],
  ["New Zealand","nz","64","...-...-...."],
  ["Nicaragua","ni","505"],
  ["Niger","ne","227"],
  ["Nigeria","ng","234"],
  ["North Korea","kp","850"],
  ["Norway","no","47","... .. ..."],
  ["Oman","om","968"],
  ["Pakistan","pk","92","...-......."],
  ["Palau","pw","680"],
  ["Palestine","ps","970"],
  ["Panama","pa","507"],
  ["Papua New Guinea","pg","675"],
  ["Paraguay","py","595"],
  ["Peru","pe","51"],
  ["Philippines","ph","63",".... ......."],
  ["Poland","pl","48","...-...-..."],
  ["Portugal","pt","351"],
  ["Puerto Rico","pr","1","",3,["787","939"]],
  ["Qatar","qa","974"],
  ["Réunion","re","262"],
  ["Romania","ro","40"],
  ["Russia","ru","7","(...) ...-..-..",0,null,"8"],
  ["Rwanda","rw","250"],
  ["Saint Kitts and Nevis","kn","1869"],
  ["Saint Lucia","lc","1758"],
  ["Saint Vincent and the Grenadines","vc","1784"],
  ["Samoa","ws","685"],
  ["San Marino","sm","378"],
  ["São Tomé and Príncipe","st","239"],
  ["Saudi Arabia","sa","966"],
  ["Senegal","sn","221"],
  ["Serbia","rs","381"],
  ["Seychelles","sc","248"],
  ["Sierra Leone","sl","232"],
  ["Singapore","sg","65","....-...."],
  ["Slovakia","sk","421"],
  ["Slovenia","si","386"],
  ["Solomon Islands","sb","677"],
  ["Somalia","so","252"],
  ["South Africa","za","27"],
  ["South Korea","kr","82","... .... ...."],
  ["South Sudan","ss","211"],
  ["Spain","es","34","... ... ..."],
  ["Sri Lanka","lk","94"],
  ["Sudan","sd","249"],
  ["Suriname","sr","597"],
  ["Swaziland","sz","268"],
  ["Sweden","se","46","(...) ...-..."],
  ["Switzerland","ch","41",".. ... .. .."],
  ["Syria","sy","963"],
  ["Taiwan","tw","886"],
  ["Tajikistan","tj","992"],
  ["Tanzania","tz","255"],
  ["Thailand","th","66"],
  ["Timor-Leste","tl","670"],
  ["Togo","tg","228"],
  ["Tonga","to","676"],
  ["Trinidad and Tobago","tt","1868"],
  ["Tunisia","tn","216"],
  ["Turkey","tr","90","... ... .. .."],
  ["Turkmenistan","tm","993"],
  ["Tuvalu","tv","688"],
  ["Uganda","ug","256"],
  ["Ukraine","ua","380","(..) ... .. .."],
  ["United Arab Emirates","ae","971"],
  ["United Kingdom","gb","44",".... ......",0,null,"0"],
  ["United States","us","1","(...) ...-....",0,["907","205","251","256","334","479","501","870","480","520","602","623","928","209","213","310","323","408","415","510","530","559","562","619","626","650","661","707","714","760","805","818","831","858","909","916","925","949","951","303","719","970","203","860","202","302","239","305","321","352","386","407","561","727","772","813","850","863","904","941","954","229","404","478","706","770","912","808","319","515","563","641","712","208","217","309","312","618","630","708","773","815","847","219","260","317","574","765","812","316","620","785","913","270","502","606","859","225","318","337","504","985","413","508","617","781","978","301","410","207","231","248","269","313","517","586","616","734","810","906","989","218","320","507","612","651","763","952","314","417","573","636","660","816","228","601","662","406","252","336","704","828","910","919","701","308","402","603","201","609","732","856","908","973","505","575","702","775","212","315","516","518","585","607","631","716","718","845","914","216","330","419","440","513","614","740","937","405","580","918","503","541","215","412","570","610","717","724","814","401","803","843","864","605","423","615","731","865","901","931","210","214","254","281","325","361","409","432","512","713","806","817","830","903","915","936","940","956","972","979","435","801","276","434","540","703","757","804","802","206","253","360","425","509","262","414","608","715","920","304","307"]],
  ["Uruguay","uy","598"],
  ["Uzbekistan","uz","998",".. ... .. .."],
  ["Vanuatu","vu","678"],
  ["Vatican City","va","39",".. .... ....",1],
  ["Venezuela","ve","58"],
  ["Vietnam","vn","84"],
  ["Yemen","ye","967"],
  ["Zambia","zm","260"],
  ["Zimbabwe","zw","263"]
]

const RAW_TERRITORIES: ReadonlyArray<RawCountry> = [
  ["American Samoa","as","1684"],
  ["Anguilla","ai","1264"],
  ["Bermuda","bm","1441"],
  ["British Virgin Islands","vg","1284"],
  ["Cayman Islands","ky","1345"],
  ["Cook Islands","ck","682"],
  ["Falkland Islands","fk","500"],
  ["Faroe Islands","fo","298"],
  ["Gibraltar","gi","350"],
  ["Greenland","gl","299"],
  ["Jersey","je","44",".... ......"],
  ["Montserrat","ms","1664"],
  ["Niue","nu","683"],
  ["Norfolk Island","nf","672"],
  ["Northern Mariana Islands","mp","1670"],
  ["Saint Barthélemy","bl","590","",1],
  ["Saint Helena","sh","290"],
  ["Saint Martin","mf","590","",2],
  ["Saint Pierre and Miquelon","pm","508"],
  ["Sint Maarten","sx","1721"],
  ["Tokelau","tk","690"],
  ["Turks and Caicos Islands","tc","1649"],
  ["U.S. Virgin Islands","vi","1340"],
  ["Wallis and Futuna","wf","681"]
]
const DEFAULT_MASK = "... ... ... ... .."

const parseCountryData = (raw: ReadonlyArray<RawCountry>): Array<PhoneCountry> =>
  raw.map(([name, iso2, dialCode, format, priority, areaCodes, nationalPrefix]) => ({
    name,
    iso2,
    dialCode,
    format: format || DEFAULT_MASK,
    priority: priority ?? 0,
    areaCodes: areaCodes ?? null,
    ...(nationalPrefix ? { nationalPrefix } : {})
  }))

/** Mantine's `ALL_COUNTRIES`. */
export const PHONE_COUNTRIES: ReadonlyArray<PhoneCountry> = parseCountryData([...RAW_COUNTRIES, ...RAW_TERRITORIES])

/** Mantine's `getMaskDigitCount`. */
export const getMaskDigitCount = (format: string): number => {
  let count = 0
  for (let i = 0; i < format.length; i++) if (format[i] === ".") count++
  return count
}

/** Mantine's `formatPhoneNumber`. */
export const formatPhoneNumber = (rawValue: string, country: PhoneCountry): string => {
  if (!rawValue) return ""
  const digits = rawValue.replace(/\D/g, "")
  if (!digits) return ""
  const { dialCode, format } = country
  if (!digits.startsWith(dialCode)) return `+${digits}`
  const national = digits.slice(dialCode.length).slice(0, getMaskDigitCount(format))
  let result = ""
  let index = 0
  for (let i = 0; i < format.length; i++) {
    if (index >= national.length) break
    if (format[i] === ".") {
      result += national[index]
      index++
    } else result += format[i]
  }
  return `+${dialCode} ${result}`
}

/** Mantine's `clampToMask`. */
export const clampToMask = (rawValue: string, country: PhoneCountry | null): string => {
  const digits = rawValue.replace(/\D/g, "")
  if (!digits) return ""
  if (!country) return `+${digits}`
  const { dialCode, format } = country
  if (digits.startsWith(dialCode)) return `+${dialCode}${digits.slice(dialCode.length).slice(0, getMaskDigitCount(format))}`
  return `+${digits}`
}

/** Mantine's `getDigits`. */
export const getDigits = (value: string): string => {
  if (!value) return ""
  const digits = value.replace(/\D/g, "")
  return value[0] === "+" ? `+${digits}` : digits
}

/** Mantine's `parsePhoneValue`. */
export const parsePhoneValue = (value: string, withExtension = false) => {
  const index = withExtension ? value.search(/x/i) : -1
  return {
    phoneNumber: index === -1 ? value : value.slice(0, index).trimEnd(),
    extension: index === -1 ? undefined : value.slice(index + 1).replace(/\D/g, "")
  }
}

/** Mantine's `matchesAreaCode`. */
export const matchesAreaCode = (country: PhoneCountry, inputValue: string): boolean => {
  if (!country.areaCodes) return false
  const digits = inputValue.replace(/\D/g, "")
  if (!digits.startsWith(country.dialCode)) return false
  const national = digits.slice(country.dialCode.length)
  return country.areaCodes.some((areaCode) => national.startsWith(areaCode))
}

/** Mantine's `guessCountry`. */
export const guessCountry = (
  inputValue: string,
  countries: ReadonlyArray<PhoneCountry>,
  defaultCountry?: string
): PhoneCountry | undefined => {
  const digits = inputValue.replace(/\D/g, "")
  const fallback = () => defaultCountry ? countries.find((c) => c.iso2 === defaultCountry.toLowerCase()) : undefined
  if (!digits) return fallback()
  for (let length = Math.min(4, digits.length); length > 0; length--) {
    const prefix = digits.slice(0, length)
    const matching = countries.filter((c) => c.dialCode === prefix)
    if (matching.length === 0) continue
    const areaMatch = matching.find((c) => matchesAreaCode(c, digits))
    if (areaMatch) return areaMatch
    return [...matching].sort((a, b) => a.priority - b.priority)[0]
  }
  return fallback()
}

/** Mantine's `getCountries`. */
export const getCountries = (
  all: ReadonlyArray<PhoneCountry>,
  options: {
    readonly onlyCountries?: ReadonlyArray<string> | undefined
    readonly excludeCountries?: ReadonlyArray<string> | undefined
    readonly preferredCountries?: ReadonlyArray<string> | undefined
  }
) => {
  let filtered = all
  if (options.onlyCountries && options.onlyCountries.length > 0) {
    const only = options.onlyCountries.map((c) => c.toLowerCase())
    const set = new Set(only)
    const order = new Map(only.map((iso, i) => [iso, i]))
    filtered = filtered.filter((c) => set.has(c.iso2.toLowerCase()))
      .sort((a, b) => (order.get(a.iso2.toLowerCase()) ?? 0) - (order.get(b.iso2.toLowerCase()) ?? 0))
  }
  if (options.excludeCountries && options.excludeCountries.length > 0) {
    const exclude = new Set(options.excludeCountries.map((c) => c.toLowerCase()))
    filtered = filtered.filter((c) => !exclude.has(c.iso2.toLowerCase()))
  }
  const preferredList = (options.preferredCountries ?? []).map((c) => c.toLowerCase())
    .map((iso) => filtered.find((c) => c.iso2.toLowerCase() === iso))
    .filter((c): c is PhoneCountry => c !== undefined)
  return { countries: filtered, preferredList }
}

/** Mantine's `filterCountries`. */
export const filterCountries = (
  countries: ReadonlyArray<PhoneCountry>,
  search: string,
  getCountryLabel?: (country: PhoneCountry) => string
): ReadonlyArray<PhoneCountry> => {
  if (!search) return countries
  const term = search.toLowerCase().trim().replace(/^\+/, "")
  return countries.filter((c) =>
    c.name.toLowerCase().includes(term) ||
    (getCountryLabel !== undefined && getCountryLabel(c).toLowerCase().includes(term)) ||
    c.dialCode.includes(term) ||
    c.iso2.toLowerCase() === term
  )
}

/** Mantine's `buildRawValue`. */
export const buildRawValue = (inputValue: string, options: {
  readonly canAutoDetect: boolean
  readonly international: boolean
  readonly selectedCountry: PhoneCountry | null
  readonly normalizeNationalPrefix?: boolean | undefined
  readonly forceNationalPrefix?: boolean | undefined
  readonly preferSelectedCountry?: boolean | undefined
}): string => {
  const { canAutoDetect, international, selectedCountry } = options
  const normalizeNationalPrefix = options.normalizeNationalPrefix ?? true
  const forceNationalPrefix = options.forceNationalPrefix ?? false
  const raw = getDigits(inputValue)
  const digitsOnly = raw.replace(/^\+/, "")
  const startsWithDialCode = !!selectedCountry && digitsOnly.startsWith(selectedCountry.dialCode) &&
    (raw.startsWith("+") || selectedCountry.iso2 !== "kz" || digitsOnly.length > getMaskDigitCount(selectedCountry.format))
  const strip = (digits: string) =>
    normalizeNationalPrefix && selectedCountry?.nationalPrefix && digits.startsWith(selectedCountry.nationalPrefix) &&
      (forceNationalPrefix || selectedCountry.nationalPrefix === "0" || digits.length > getMaskDigitCount(selectedCountry.format))
      ? digits.slice(selectedCountry.nationalPrefix.length)
      : digits
  if (!international && selectedCountry && !(canAutoDetect && raw.startsWith("+"))) {
    return `+${selectedCountry.dialCode}${strip(digitsOnly)}`
  }
  if (options.preferSelectedCountry && selectedCountry && !raw.startsWith("+")) {
    const national = international && startsWithDialCode ? digitsOnly.slice(selectedCountry.dialCode.length) : digitsOnly
    return `+${selectedCountry.dialCode}${strip(national)}`
  }
  if (canAutoDetect || !selectedCountry) {
    if (selectedCountry?.nationalPrefix) {
      if (raw.startsWith(`+${selectedCountry.dialCode}`)) {
        return `+${selectedCountry.dialCode}${strip(digitsOnly.slice(selectedCountry.dialCode.length))}`
      }
      if (!raw.startsWith("+") && digitsOnly.startsWith(selectedCountry.nationalPrefix)) {
        return `+${selectedCountry.dialCode}${strip(digitsOnly)}`
      }
    }
    if (selectedCountry && !raw.startsWith("+") && digitsOnly.startsWith(selectedCountry.dialCode) && !startsWithDialCode) {
      return `+${selectedCountry.dialCode}${strip(digitsOnly)}`
    }
    return raw.startsWith("+") ? raw : `+${raw}`
  }
  const national = startsWithDialCode ? digitsOnly.slice(selectedCountry.dialCode.length) : digitsOnly
  return `+${selectedCountry.dialCode}${strip(national)}`
}

// ---------------------------------------------------------------------------
// PhoneInputControl: the state Mantine keeps in hooks and refs
// ---------------------------------------------------------------------------

/** What `PhoneInput` hands its control: the options without content, and the country lists. */
interface PhoneInputConfig {
  readonly options: PhoneInputOptions<unknown> & { readonly theme: MantineTheme }
  readonly id: string
  readonly countries: ReadonlyArray<PhoneCountry>
  readonly preferredList: ReadonlyArray<PhoneCountry>
  readonly has: {
    readonly label: boolean
    readonly description: boolean
    readonly error: "none" | "flag" | "content"
    readonly success: "none" | "flag" | "content"
    readonly rightSection: "none" | "null" | "content"
  }
}

export const PhoneInputControlProps = Schema.Struct({
  value: Schema.optional(Schema.String),
  opened: Schema.Boolean,
  /** `PhoneInputConfig`: options, functions and the theme, compared by identity. */
  config: Schema.Any
})

export const PhoneInputControlModel = Schema.Struct({
  country: Schema.NullOr(Schema.String),
  search: Schema.String,
  locked: Schema.Boolean,
  consumed: Schema.Boolean,
  ambiguous: Schema.Boolean,
  userDial: Schema.Boolean,
  byCallback: Schema.Boolean,
  lastEmitted: Schema.NullOr(Schema.String),
  /** The dropdown's state as last seen, for its open transitions. */
  opened: Schema.Boolean
})
export type PhoneInputControlModel = typeof PhoneInputControlModel.Type

export const PhoneInputControlMessage = UiSchema.TaggedEnum({
  TypedNumber: { value: Schema.String },
  PickedCountry: { iso2: Schema.String },
  UpdatedSearch: { search: Schema.String },
  ChangedValue: { value: Schema.String },
  RequestedOpenDropdown: {},
  RequestedCloseDropdown: {},
  ChangedOpened: { opened: Schema.Boolean }
})

export type PhoneInputControlMessage = typeof PhoneInputControlMessage.Type

export const PhoneInputControlEvents = UiSchema.TaggedEnum({
  Changed: { value: Schema.String, formattedValue: Schema.String, country: Schema.NullOr(Schema.String) },
  ChangedCountry: { iso2: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

const PhoneField = Html.ref("PhoneField", "input")

/** Mantine's `computeCursorPosition`: where the caret goes once typed text is formatted. */
export const computeCursorPosition = (
  inputValue: string,
  cursorPos: number,
  newRaw: string,
  newFormatted: string,
  isDeletion = false
): number => {
  const newRawDigits = newRaw.replace(/\D/g, "")
  const inputDigits = inputValue.replace(/\D/g, "")
  const isFullReplace = inputDigits.length <= newRawDigits.length - inputDigits.length + 1
  if (!isDeletion && (isFullReplace || cursorPos >= inputValue.length)) return newFormatted.length
  const digitsBeforeCursor = inputValue.slice(0, cursorPos).replace(/\D/g, "").length
  if (digitsBeforeCursor === 0) return Math.min(cursorPos, Math.max(newFormatted.search(/\d/), 0))
  let seen = 0
  for (let i = 0; i < newFormatted.length; i++) {
    if (/\d/.test(newFormatted[i]!)) {
      seen++
      if (seen === digitsBeforeCursor) return i + 1
    }
  }
  return newFormatted.length
}

/**
 * The field's DOM side, as Mantine's handlers: moves the selection over a
 * separator before Backspace or Delete so the key removes a digit, and puts
 * the caret where `computeCursorPosition` says once an edit is formatted.
 */
export const TrackPhoneInput = Mount.make(
  "TrackPhoneInput",
  { args: { withExtension: Schema.Boolean } },
  (node: HTMLInputElement, args) =>
    Effect.gen(function*() {
      const view = node.ownerDocument.defaultView
      const onKeyDown = (event: KeyboardEvent) => {
        if (node.readOnly || event.defaultPrevented || event.isComposing) return
        const cursor = node.selectionStart
        if (cursor === null || cursor !== node.selectionEnd || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
          return
        }
        if (event.key === "Backspace" && cursor > 0) {
          let start = cursor - 1
          while (start > 0 && !/[\d+x]/i.test(node.value[start]!)) start--
          node.setSelectionRange(start, cursor)
        } else if (event.key === "Delete" && cursor < node.value.length) {
          let start = cursor
          while (start < node.value.length && !/[\dx]/i.test(node.value[start]!)) start++
          if (start < node.value.length) node.setSelectionRange(start, start + 1)
          else if (node.value !== "+") event.preventDefault()
        }
      }
      const onInput = (event: Event) => {
        const typed = node.value
        const restartIndex = Math.max(typed.lastIndexOf("+"), 0)
        const inputValue = typed.slice(restartIndex)
        const { phoneNumber, extension } = parsePhoneValue(inputValue, args.withExtension)
        if (extension !== undefined || getDigits(phoneNumber).replace(/^\+/, "") === "") return
        const cursorPos = Math.max((node.selectionStart ?? typed.length) - restartIndex, 0)
        const deletion = ((event as InputEvent).inputType ?? "").startsWith("delete")
        view?.requestAnimationFrame(() => {
          if (node.ownerDocument.activeElement !== node) return
          const shown = node.value
          const caret = computeCursorPosition(phoneNumber, Math.min(cursorPos, phoneNumber.length), shown, shown, deletion)
          node.setSelectionRange(caret, caret)
        })
      }
      node.addEventListener("keydown", onKeyDown)
      node.addEventListener("input", onInput)
      yield* Effect.never.pipe(Effect.ensuring(Effect.sync(() => {
        node.removeEventListener("keydown", onKeyDown)
        node.removeEventListener("input", onInput)
      })))
    }).pipe(Effect.as(undefined as never))
)

const configOf = (props: { readonly config: unknown }) => props.config as PhoneInputConfig

const detectCountry = (config: PhoneInputConfig, rawValue: string) => {
  const { options, countries } = config
  const { phoneNumber } = parsePhoneValue(rawValue, options.withExtension)
  const detected = guessCountry(phoneNumber, countries)
  if (!detected || !options.resolveCountry) return { country: detected, resolvedByCallback: false }
  const candidates = countries.filter((c) => c.dialCode === detected.dialCode)
  if (candidates.length < 2) return { country: detected, resolvedByCallback: false }
  const iso2 = options.resolveCountry(phoneNumber, candidates)
  const resolved = candidates.find((c) => c.iso2 === iso2?.toLowerCase())
  return { country: resolved ?? detected, resolvedByCallback: !!resolved }
}

const findCountry = (config: PhoneInputConfig, iso2: string | null | undefined) =>
  iso2 == null ? null : config.countries.find((c) => c.iso2 === iso2.toLowerCase()) ?? null

const initialCountryOf = (config: PhoneInputConfig, value: string | undefined) => {
  const detection = value ? detectCountry(config, value) : undefined
  const fallback = config.options.defaultCountry ? findCountry(config, config.options.defaultCountry) : null
  return { country: detection?.country ?? fallback, resolvedByCallback: detection?.resolvedByCallback ?? false }
}

/** The value Mantine works from: the caller's, or `+<dial code>` for an uncontrolled international field. */
const currentValue = (config: PhoneInputConfig, value: string | undefined) => {
  if (value !== undefined) return value
  const initial = initialCountryOf(config, undefined).country
  return initial && config.options.international !== false ? `+${initial.dialCode}` : ""
}

const formatValue = (config: PhoneInputConfig, rawValue: string, country: PhoneCountry | null) => {
  const { phoneNumber, extension } = parsePhoneValue(rawValue, config.options.withExtension)
  const formatted = phoneNumber === "+" ? "+" : country ? formatPhoneNumber(phoneNumber, country) : phoneNumber
  return extension === undefined ? formatted : `${formatted.trimEnd()} x${extension}`
}

const toDisplayValue = (config: PhoneInputConfig, formatted: string, country: PhoneCountry | null) =>
  config.options.international !== false || !country ? formatted : formatted.replace(`+${country.dialCode} `, "")

export const PhoneInputControl = Html.component({
  name: "PhoneInput",
  props: PhoneInputControlProps,
  model: PhoneInputControlModel,
  message: PhoneInputControlMessage,
  events: PhoneInputControlEvents,
  slots: ["label", "description", "error", "success", "rightSection"],
  restore: false
}).make({
  init: ({ props }) => {
    const config = configOf(props)
    const initial = initialCountryOf(config, props.value)
    return {
      country: initial.country?.iso2 ?? null,
      search: "",
      locked: false,
      consumed: false,
      ambiguous: false,
      userDial: false,
      byCallback: initial.resolvedByCallback,
      lastEmitted: null,
      opened: props.opened
    }
  },
  update: ($, message) => {
    const config = configOf($.props)
    const options = config.options
    const international = options.international !== false
    const withExtension = options.withExtension === true
    const value = currentValue(config, $.props.value)
    const selected = findCountry(config, $.model.country)
    const phoneValue = parsePhoneValue(value, withExtension).phoneNumber
    const isDetectedCountryDifferent = (
      detected: PhoneCountry,
      current: PhoneCountry | null,
      rawValue: string,
      resolvedByCallback = false
    ) =>
      detected.iso2 !== current?.iso2 &&
      (detected.dialCode !== current?.dialCode ||
        matchesAreaCode(detected, parsePhoneValue(rawValue, withExtension).phoneNumber) ||
        resolvedByCallback || $.model.byCallback)
    const changed = (rawValue: string, country: PhoneCountry | null, formattedValue = formatValue(config, rawValue, country)) =>
      PhoneInputControlEvents.Changed({ value: rawValue, formattedValue, country: country?.iso2 ?? null })
    return PhoneInputControlMessage.match(message, {
      TypedNumber: ({ value: input }) => {
        const restartIndex = Math.max(input.lastIndexOf("+"), 0)
        const inputValue = input.slice(restartIndex)
        const { phoneNumber: inputNumber, extension: inputExtension } = parsePhoneValue(inputValue, withExtension)
        const digitsOnly = getDigits(inputNumber).replace(/^\+/, "")
        const hasPlus = inputNumber.includes("+")
        const autoDetectEnabled = options.withCountryAutoDetect === true || !selected
        let locked = $.model.locked
        const canAutoDetect = autoDetectEnabled && !locked
        if (!digitsOnly) {
          if (options.withCountryAutoDetect || !selected) locked = false
          const next = $.evolve({ consumed: false, ambiguous: false, userDial: hasPlus, locked, lastEmitted: hasPlus ? "+" : "" })
          return hasPlus ? next.emit(changed("+", selected, "+")) : next.emit(changed("", selected))
        }
        const typedRaw = getDigits(inputNumber)
        const hasInternationalPrefix = typedRaw.startsWith("+")
        const typedCountry = selected && hasInternationalPrefix && (locked || !autoDetectEnabled)
          ? detectCountry(config, typedRaw).country
          : undefined
        const dialCodeChanged = !!typedCountry && typedCountry.dialCode !== selected?.dialCode
        const detectNow = canAutoDetect || dialCodeChanged || (hasInternationalPrefix && !canAutoDetect && !typedCountry)
        if (dialCodeChanged) locked = false
        const preferSelectedCountry = !!selected && !hasInternationalPrefix
        const nationalDigits = international && typedRaw.startsWith(`+${selected?.dialCode}`)
          ? typedRaw.slice((selected?.dialCode.length ?? 0) + 1)
          : typedRaw.replace(/^\+/, "")
        const nationalPrefix = selected?.nationalPrefix
        const hasNationalPrefix = !!nationalPrefix && nationalDigits.startsWith(nationalPrefix)
        const previousDisplay = selected
          ? toDisplayValue(config, formatPhoneNumber(phoneValue, selected), selected)
          : phoneValue
        const addedLength = inputNumber.length - previousDisplay.length
        const isInsertion = addedLength > 0 &&
          Array.from({ length: previousDisplay.length + 1 }, (_, index) => index).some((index) =>
            inputNumber.slice(0, index) + inputNumber.slice(index + addedLength) === previousDisplay
          )
        const replacesValue = !inputNumber.startsWith(previousDisplay) && !previousDisplay.startsWith(inputNumber) &&
          !isInsertion
        let userDial = $.model.userDial
        let ambiguous = $.model.ambiguous
        if (!previousDisplay || replacesValue || restartIndex > 0 || phoneValue === "+") userDial = hasInternationalPrefix
        if (!hasNationalPrefix || replacesValue || restartIndex > 0 || userDial) ambiguous = false
        if (hasNationalPrefix && phoneValue === `+${selected!.dialCode}` && !userDial) ambiguous = true
        const behavior = options.nationalPrefixBehavior ?? "auto"
        const forceNationalPrefix = (behavior === "strip" || (behavior === "auto" && international && !hasInternationalPrefix)) &&
          hasNationalPrefix && !userDial && !$.model.consumed &&
          (!phoneValue || phoneValue === `+${selected!.dialCode}` ||
            (replacesValue && (nationalDigits.length === nationalPrefix?.length || inputNumber[0] !== previousDisplay[0]))) &&
          (!hasInternationalPrefix || nationalDigits === nationalPrefix)
        const normalizeNationalPrefix = behavior !== "preserve" &&
          (!hasNationalPrefix || nationalPrefix === "0" || forceNationalPrefix ||
            (nationalDigits.length > getMaskDigitCount(selected!.format) &&
              (!phoneValue || phoneValue === `+${selected!.dialCode}` || replacesValue || ambiguous)))
        const fullRaw = buildRawValue(inputNumber, {
          canAutoDetect: detectNow,
          international,
          selectedCountry: selected,
          normalizeNationalPrefix,
          forceNationalPrefix,
          preferSelectedCountry
        })
        if (hasNationalPrefix && fullRaw !== `+${selected!.dialCode}${nationalDigits}`) ambiguous = false
        let country = selected
        let byCallback = $.model.byCallback
        let countryChanged = false
        if (detectNow) {
          const { country: detected, resolvedByCallback } = detectCountry(config, fullRaw)
          if (detected && isDetectedCountryDifferent(detected, selected, fullRaw, resolvedByCallback)) {
            country = detected
            byCallback = resolvedByCallback
            countryChanged = true
          } else if (detected?.iso2 === country?.iso2) byCallback = resolvedByCallback
        }
        const newRaw = clampToMask(fullRaw, country)
        if (international && !hasInternationalPrefix && fullRaw === `+${typedRaw}`) userDial = true
        const consumed = forceNationalPrefix && newRaw === `+${country?.dialCode}`
        const newValue = inputExtension === undefined ? newRaw : `${newRaw}x${inputExtension}`
        const step = $.evolve({
          country: country?.iso2 ?? null,
          locked,
          userDial,
          ambiguous,
          consumed,
          byCallback,
          lastEmitted: newValue
        })
        const withCountry = countryChanged ? step.emit(PhoneInputControlEvents.ChangedCountry({ iso2: country!.iso2 })) : step
        return withCountry.emit(changed(newValue, country))
      },
      PickedCountry: ({ iso2 }) => {
        const country = findCountry(config, iso2)
        if (country === null) return $.model
        const { extension } = parsePhoneValue(value, withExtension)
        const currentDigits = phoneValue.replace(/\D/g, "")
        const oldDialCode = selected?.dialCode
        const newRaw = oldDialCode && currentDigits.startsWith(oldDialCode)
          ? `+${country.dialCode}${currentDigits.slice(oldDialCode.length)}`
          : `+${country.dialCode}`
        const clamped = clampToMask(newRaw, country)
        const next = extension === undefined ? clamped : `${clamped}x${extension}`
        return $.evolve({
          country: country.iso2,
          locked: true,
          byCallback: false,
          consumed: false,
          ambiguous: false,
          userDial: false,
          search: "",
          lastEmitted: next
        })
          .emit(PhoneInputControlEvents.ChangedCountry({ iso2: country.iso2 }))
          .emit(changed(next, country))
          .emit(PhoneInputControlEvents.RequestedClose())
          .run(Command.asNoop(HtmlCommand.Focus.make({ ref: PhoneField })))
      },
      UpdatedSearch: ({ search }) => $.evolve({ search }),
      // Mantine's country button is `disabled` when disabled or read-only: nothing opens it.
      RequestedOpenDropdown: () =>
        options.disabled === true || options.readOnly === true ? $.model : $.emit(PhoneInputControlEvents.RequestedOpen()),
      RequestedCloseDropdown: () => $.evolve({ search: "" }).emit(PhoneInputControlEvents.RequestedClose()),
      // Mantine's `onDropdownOpen`: `focusTarget()` without a search, the
      // field (the search field is focused as the popup opens).
      ChangedOpened: ({ opened }) => {
        const step = $.evolve({ opened })
        return opened && !$.model.opened && options.searchable === false
          ? step.run(Command.asNoop(HtmlCommand.Focus.make({ ref: PhoneField })))
          : step
      },
      ChangedValue: ({ value: next }) => {
        const reset = next !== $.model.lastEmitted
        const base = reset ? { userDial: false, consumed: false, ambiguous: false } : {}
        const isOwnEcho = next === $.model.lastEmitted
        if (next && !isOwnEcho) {
          const { country: detected, resolvedByCallback } = detectCountry(config, next)
          if (detected) {
            if (isDetectedCountryDifferent(detected, selected, next, resolvedByCallback)) {
              return $.evolve({ ...base, byCallback: resolvedByCallback, country: detected.iso2 })
                .emit(PhoneInputControlEvents.ChangedCountry({ iso2: detected.iso2 }))
            }
            return $.evolve(detected.iso2 === selected?.iso2 ? { ...base, byCallback: resolvedByCallback } : base)
          }
        }
        if ($.model.country !== null && selected === null) {
          const fallback = config.countries[0] ?? null
          const step = $.evolve({ ...base, byCallback: false, country: fallback?.iso2 ?? null })
          return fallback ? step.emit(PhoneInputControlEvents.ChangedCountry({ iso2: fallback.iso2 })) : step
        }
        return $.evolve(base)
      }
    })
  },
  subscriptions: ({ props }) => [
    props.value !== undefined &&
    Subscription.make("value", props.value, (value: string) => Stream.make(PhoneInputControlMessage.ChangedValue({ value }))),
    Subscription.make("opened", props.opened, (opened: boolean) => Stream.make(PhoneInputControlMessage.ChangedOpened({ opened })))
  ],
  view: (h, model) => {
    const config = configOf(h.props)
    const { options, has } = config
    const theme = options.theme
    const selected = findCountry(config, model.country)
    const value = currentValue(config, h.props.value)
    const getStyles = createStyles<PhoneInputSelector, typeof options>({
      name: "PhoneInput",
      classes: PhoneInputClasses,
      props: { ...options, className: undefined, style: undefined, vars: undefined }
    })
    const size = (options.size ?? "sm") as string
    const disabled = options.disabled === true
    const readOnly = options.readOnly === true
    const opened = h.props.opened
    const nh = h as unknown as Html.H<never>
    const flag = (country: PhoneCountry | null) => options.renderFlag?.(nh, country) as View.Input<PhoneInputControlMessage>
    const preferredSet = new Set(config.preferredList.map((c) => c.iso2))
    const main = preferredSet.size > 0 ? config.countries.filter((c) => !preferredSet.has(c.iso2)) : config.countries
    const searched = model.search ? filterCountries(main, model.search, options.getCountryLabel) : main
    const searchedPreferred = model.search
      ? filterCountries(config.preferredList, model.search, options.getCountryLabel)
      : config.preferredList
    const label = selected ? options.getCountryLabel?.(selected) ?? selected.name : options.selectCountryLabel ?? "Select country"
    const styled = (selector: PhoneInputSelector) => applyBox(h.span, getStyles(selector))
    const buttonContent = options.renderFlag
      ? styled("countryButtonFlag").children(flag(selected))
      : selected
      ? styled("countryButtonCode").children(selected.iso2.toUpperCase())
      : undefined
    const optionContent = (country: PhoneCountry) =>
      options.renderCountryOption
        ? options.renderCountryOption(nh, country) as View.Input<PhoneInputControlMessage>
        : styled("countryOption").children(
          options.renderFlag ? flag(country) : undefined,
          styled("optionName").children(country.name),
          styled("optionDialCode").children("+", country.dialCode)
        )
    const leftSectionWidth: Record<string, number> = { xs: 42, sm: 42, md: 50, lg: 54, xl: 58 }
    const items = [...searchedPreferred, ...searched].map((c) => ({ value: c.iso2, label: c.name }))
    // The Combobox port types its node loosely; it's this component's content.
    const combobox: any = Combobox(h, {
      ...options.comboboxProps,
      theme,
      opened,
      staticSelector: "PhoneInput",
      classNames: options.classNames as any,
      styles: options.styles as any,
      unstyled: options.unstyled,
      size,
      readOnly,
      targetType: "button",
      // Mantine's `onDropdownOpen`: `focusSearchInput()` when searchable, else
      // `focusTarget()`, the field (`ChangedOpened`); never the button.
      focusSearchOnOpen: true,
      items,
      value: selected?.iso2 ?? null,
      search: model.search,
      onSearchChange: (search) => PhoneInputControlMessage.UpdatedSearch({ search }),
      // Mantine's effect on the search: the first option, while open.
      selectFirstOptionOnChange: "open",
      onDropdownOpen: PhoneInputControlMessage.RequestedOpenDropdown(),
      onDropdownClose: PhoneInputControlMessage.RequestedCloseDropdown(),
      onOptionSubmit: (iso2) => PhoneInputControlMessage.PickedCountry({ iso2 }),
      view: (combobox) => {
        // The kit's trigger writes its own state attributes: Mantine's go after it.
        const button = (ComboboxTarget(
          combobox,
          applyBox(
            h.button,
            unstyledButtonStyles(getStyles("countryButton", { focusable: true }), { theme, unstyled: options.unstyled }),
            {}
          ).attrs({ type: "button" }),
          { withAriaAttributes: false }
        ) as any).attrs({ disabled: disabled || readOnly ? "" : undefined, "aria-label": label }).children(
          buttonContent,
          options.withChevron === true && ComboboxChevron(h, { size, theme })
        )
        // Mantine's `handleInputKeyDown`: the open list's keys from the field.
        let field: any = combobox.kit.listKeys(h.input).ref(PhoneField).value(toDisplayValue(config, formatValue(config, value, selected), selected))
        if (!disabled && !readOnly) {
          field = field.on("input", ({ value: typed }: { readonly value: string }) =>
            PhoneInputControlMessage.TypedNumber({ value: typed })
          ).onMount(TrackPhoneInput({ withExtension: options.withExtension === true }))
        }
        const { root } = renderInputBase(h, field, {
          ...(options as any),
          id: config.id,
          value: undefined,
          onChange: undefined,
          label: has.label ? h.slots.label : undefined,
          description: has.description ? h.slots.description : undefined,
          error: has.error === "content" ? h.slots.error : has.error === "flag",
          success: has.success === "content" ? h.slots.success : has.success === "flag",
          rightSection: has.rightSection === "content" ? h.slots.rightSection : has.rightSection === "null" ? null : undefined,
          leftSection: button,
          leftSectionPointerEvents: "all",
          leftSectionWidth: leftSectionWidth[size],
          size,
          inputContainer: (frame: any) =>
            (ComboboxDropdownTarget(combobox, frame) as any).attrs({ "data-disabled": disabled ? "true" : undefined })
        }, {
          staticSelector: "PhoneInput",
          fieldAttrs: {
            ...textFieldAttrs({ ...options, value: undefined } as any),
            type: "tel",
            inputmode: options.withExtension ? "text" : undefined,
            autocomplete: options.autoComplete ?? "off",
            "data-expanded": opened ? "true" : undefined,
            "data-mantine-stop-propagation": opened ? "true" : undefined
          }
        })
        const dropdown = ComboboxDropdown(combobox, { hidden: readOnly || disabled }).children(
          options.searchable !== false &&
            ComboboxSearch(combobox, {
              placeholder: options.searchPlaceholder ?? "Search countries",
              attrs: { autocomplete: "search-countries" }
            }),
          ComboboxOptions(combobox).children(
            ScrollAreaAutosize(h, {
              mah: options.maxDropdownHeight ?? 250,
              type: "scroll",
              theme,
              children: [
                ...(searchedPreferred.length > 0
                  ? [
                    ...searchedPreferred.map((c) => ComboboxOption(combobox, { value: c.iso2 }).children(optionContent(c))),
                    applyBox(h.div, getStyles("divider"))
                  ]
                  : []),
                ...searched.map((c) => ComboboxOption(combobox, { value: c.iso2 }).children(optionContent(c))),
                searched.length === 0 && searchedPreferred.length === 0 && present(options.nothingFoundMessage) &&
                ComboboxEmpty(combobox).children(options.nothingFoundMessage)
              ] as any
            })
          )
        )
        return [root, dropdown] as any
      }
    })
    return combobox
  }
})

const presence = (node: unknown): "none" | "flag" | "content" =>
  !present(node) ? "none" : node === true ? "flag" : "content"

export const PhoneInput = <Msg>(h: Html.H<Msg>, options: PhoneInputOptions<Msg> = {}) => {
  const props = useInputProps(
    "InputBase",
    { withAria: true, size: "sm" } as Partial<PhoneInputOptions<Msg>>,
    useProps("PhoneInput", phoneInputDefaults as Partial<PhoneInputOptions<Msg>>, options)
  )
  const id = deriveInputId(h, "PhoneInput", props)
  const { countries, preferredList } = getCountries(PHONE_COUNTRIES, props)
  const config: PhoneInputConfig = {
    options: props as PhoneInputConfig["options"],
    id,
    countries,
    preferredList,
    has: {
      label: present(props.label),
      description: present(props.description),
      error: presence(props.error),
      success: presence(props.success),
      rightSection: props.rightSection === null ? "null" : present(props.rightSection) ? "content" : "none"
    }
  }
  const find = (iso2: string | null) => iso2 === null ? null : countries.find((c) => c.iso2 === iso2) ?? null
  // `config` is `Schema.Any`, which widens the child's requirements: it has none.
  const control = PhoneInputControl(h, {
    key: id,
    props: { ...(props.value === undefined ? {} : { value: props.value }), opened: props.dropdownOpened === true, config },
    slots: {
      label: props.label as View.Input<Msg>,
      description: props.description as View.Input<Msg>,
      error: (typeof props.error === "boolean" ? undefined : props.error) as View.Input<Msg>,
      success: (typeof props.success === "boolean" ? undefined : props.success) as View.Input<Msg>,
      rightSection: (props.rightSection ?? undefined) as View.Input<Msg>
    },
    onEmit: {
      Changed: ({ value, formattedValue, country }) =>
        props.onChange?.(value, {
          formattedValue,
          country: find(country),
          ...(props.withExtension ? { extension: parsePhoneValue(value, true).extension ?? "" } : {})
        }),
      ChangedCountry: ({ iso2 }) => {
        const country = find(iso2)
        return country === null ? undefined : props.onCountryChange?.(country)
      },
      RequestedOpen: () => props.onDropdownOpen,
      RequestedClose: () => props.onDropdownClose
    }
  })
  return control as unknown as View.Input<Msg>
}

const phoneInputDefaults = {
  size: "sm",
  searchable: true,
  international: true,
  nationalPrefixBehavior: "auto",
  maxDropdownHeight: 250,
  searchPlaceholder: "Search countries",
  selectCountryLabel: "Select country"
} as const
