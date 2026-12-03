# Geist — the typeface Raster ships

`rasterFonts: 'asset'` (the preset's default) states one `@font-face` per voice pointing at
`/fonts/geist-latin-wght.woff2` and `/fonts/geist-mono-latin-wght.woff2`. Those two files are copied
here verbatim from `unocss-preset-quasar/packages/preset/fonts/`, so the style's own typeface reaches
the browser without a second font package and without a build-time fetch.

Latin subset, variable weight 100–900, SIL Open Font License 1.1 (`OFL-Geist.txt`). A preset upgrade
that changes the files is a copy, not a dependency: re-copy them and this directory stays the single
place the app's font files live.
