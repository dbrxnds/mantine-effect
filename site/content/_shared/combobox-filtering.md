## Options filtering

By default, `{{component}}` filters options by checking if the option label contains the input value. You can change this behavior with the `filter` option. The `filter` function receives an object with the following properties as a single argument:

- `options` – array of options or options groups, all options are in `{ value: string; label: string; disabled?: boolean }` format
- `search` – current search query
- `limit` – value of the `limit` option passed to `{{component}}`

Example of a custom filter function that matches options by words instead of letter sequence:
