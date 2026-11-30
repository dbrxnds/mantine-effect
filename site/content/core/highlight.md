---
title: Highlight
description: Highlight given part of a string with mark
group: Typography
props: Highlight
styles: Highlight
upstream: core/highlight
source: components/Highlight.ts
---

## Usage

Use the Highlight component to highlight substrings within text using the HTML `mark` element.

Pass the text as `children` and specify which substring(s) to highlight with the `highlight` option.
Matching is **case-insensitive** and **accent-insensitive** by default, and highlights all occurrences
of the matched substring. Use the `caseInsensitive` and `accentInsensitive` options to opt out.

:::Note{tone="port" title="Effect UI"}
The text is the `children` option, a string, not the builder's children: Highlight splits it into
plain and highlighted chunks, and returns the Text root already holding them.
:::

::Demo{id="usage"}

## Matching behavior

- **Case-insensitive**: 'hello' matches 'Hello', 'HELLO', 'hElLo', etc. (controlled by `caseInsensitive`, defaults to `true`)
- **Accent-insensitive**: 'cafe' matches 'café', 'cafè', 'CAFÉ', etc. (controlled by `accentInsensitive`, defaults to `true`)
- **All occurrences**: Every instance of the matched substring is highlighted
- **Special characters**: Regex special characters like `[`, `]`, `(`, `)` are automatically escaped and treated as literal text
- **Whitespace**: Leading and trailing whitespace in highlight strings is trimmed and ignored
- **Empty strings**: Empty or whitespace-only highlight strings are ignored

## Case-sensitive matching

Set `caseInsensitive: false` to only match substrings with the same casing as the highlight term:

::Demo{id="case-insensitive"}

## Accent-sensitive matching

Set `accentInsensitive: false` to require accented characters in the text to match the highlight term exactly:

::Demo{id="accent-insensitive"}

## Highlight multiple substrings

To highlight multiple substrings, provide an array of values.
When multiple substrings are provided, longer matches take precedence to avoid partial overlaps.

::Demo{id="multiple"}

## Custom colors per term

You can assign different colors to different highlighted terms by providing an array of objects with `text` and `color` properties:

::Demo{id="colors"}

## Whole word matching

Use the `wholeWord` option to match only complete words. When enabled, 'the' will not match 'there' or 'theme':

::Demo{id="wholeword"}

## Change highlight styles

Default [Mark](/core/mark/) styles can be overwritten with the `highlightStyles` option,
which accepts either an object with styles or a function that receives the theme as a parameter and returns styles:

::Demo{id="styles"}

## Text props

Highlight is based on the [Text](/core/text/) component - all Text options except `color` are available.
Use the `color` option to change the highlight background color, not the text color.

::Demo{id="props"}
