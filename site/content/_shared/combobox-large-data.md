## Large data sets

The best strategy for large data sets is to limit the number of options that are rendered at the same time. You can do this with the `limit` option. Note that if you use a custom `filter` function, you need to implement your own logic to limit the number of options in `filter`.

Example of `{{component}}` with 100,000 options, 5 options are rendered at the same time:
