/**
 * The styles a utility cannot express.
 *
 * A utility styles the element that carries it and nothing else; a descendant selector or a
 * pseudo-element needs a rule. Each rule is keyed on the plain class the template writes and the
 * descendant part is built with `symbols.selector` — the same mechanism the preset uses. The
 * variant form (`[&_.q-item__section--avatar]`) is not an option: `presetWind4` reads the `--`
 * inside an arbitrary variant as a custom property and lightningcss then refuses the sheet.
 *
 * Every block below used to be a `<style>` block in the component. Declarations are copied as
 * written, including the ones whose `var()` has no definition — a no-op there stays a no-op.
 *
 * Plain JavaScript (.mjs) on purpose: vitrify transpiles `vitrify.config.ts` alone and imports the
 * result, so a relative import of a TypeScript module cannot resolve there (no bundling step,
 * `ERR_MODULE_NOT_FOUND`).
 */

/** @type {import('unocss').Rule[]} */
const rules = [
  // AgendaChip: one pet is one row of a day cell. The chip fills the cell, so a content-sized
  // chip (91px of a 127px column) is what pushed the name and two badges onto a second line.
  [
    /^agenda-chip$/,
    function* (_match, { symbols }) {
      const at = (suffix) => (selector) => `${selector}${suffix}`
      yield {
        [symbols.selector]: at(' .q-chip'),
        margin: '0',
        'min-width': '0',
        width: '100%',
        'max-width': '100%',
        'padding-inline': 'var(--q-space-xs)'
      }
      yield {
        [symbols.selector]: at(' .q-chip__content'),
        'min-width': '0',
        // the chip's 1.25em content bump is card scale; a row reads the chip's own label-large
        'font-size': '1em'
      }
      yield {
        [symbols.selector]: at(' .q-chip__content > div'),
        'min-width': '0',
        'max-width': '100%'
      }
      yield {
        // The chip's overline carries a card's tracking, so in a row the time is set at its own
        // line box, or every line would be as tall as a heading.
        [symbols.selector]: at(' .q-chip__content .pet-chip__overline'),
        'font-size': '11px',
        'letter-spacing': '0',
        'line-height': '1.4'
      }
    }
  ],

  // The head and the day columns pan together. The preset's sticky-head rule also pins the head to
  // the scrollport's left edge, which would leave the labels behind while the columns moved: keep
  // the vertical pin, drop the horizontal one.
  [
    /^agenda-scroll$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) =>
          `${selector} .q-calendar-agenda__head.q-calendar__sticky`,
        left: 'auto'
      }
    }
  ],

  // AvailabilityCard: an empty range makes QDate print "—" twice. Hide both placeholders and state
  // what to do instead in the same slot, on the card's own header, so the calendar keeps its box.
  [
    /^range-empty$/,
    function* (_match, { symbols }) {
      const at = (suffix) => (selector) => `${selector}${suffix}`
      yield {
        [symbols.selector]: at(' .q-date__header-title-label'),
        display: 'none'
      }
      yield {
        [symbols.selector]: at(' .q-date__header-subtitle'),
        display: 'none'
      }
      yield {
        [symbols.selector]: at(' .q-date__header::after'),
        content: 'var(--availability-hint)',
        display: 'block',
        padding: '8px 16px 0',
        'font-size': 'var(--q-body-small-size)',
        color: 'var(--q-on-surface-variant)'
      }
    }
  ],

  // The label sheets chose a transparent standard-field control; making every standard control
  // transparent belongs to a consumer, not to the preset. The class is not called `print-field`:
  // wind4 declares `print` as a variant, and its separator is `-` as well as `:`, so any candidate
  // that starts with `print-` is read as `print` + a utility that does not exist and never reaches
  // a rule (`sheet-field` likewise avoids every variant name).
  [
    /^sheet-field$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) =>
          `${selector}.q-field--standard .q-field__control`,
        // `!important`: the preset states the same selector at the same specificity, so only the
        // declaration's own weight decides which one paints.
        background: 'transparent !important'
      }
    }
  ],

  // Quasar's q-focus-helper renders at opacity 0 on these rows, which left keyboard focus
  // invisible (`outline: solid 0px` measured). Drawn from the primary token so it tracks the
  // runtime theme instead of a hardcoded colour.
  [
    /^picker-row$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) => `${selector}:focus-visible`,
        outline: '2px solid var(--q-primary)',
        'outline-offset': '-2px',
        'border-radius': '8px'
      }
    }
  ],

  // PetChip's dense variant: the chip's content is a row on the chips' own centre line.
  [
    /^pet-chip--compact$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) => `${selector} .q-chip__content`,
        'align-items': 'center'
      }
    }
  ],

  // The preset's own hit-area idiom applied horizontally: a name is one line tall, so the target
  // grows sideways to 44px and never overlaps the row above or below it.
  [
    /^pet-chip__name-link$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) => `${selector}::after`,
        content: "''",
        position: 'absolute',
        top: '50%',
        left: '0',
        right: '0',
        height: '100%',
        'min-width': 'var(--q-control-target)',
        'margin-inline': 'calc((var(--q-control-target) - 100%) / -2)',
        transform: 'translateY(-50%)'
      }
    }
  ],

  // PetFoodInput: the stacked-label band (22px) plus the row sums to the field control's own
  // measured height, the Raster labelled control token, so the composite matches a sibling input.
  [
    /^pet-food-input$/,
    function* (_match, { symbols }) {
      const at = (suffix) => (selector) => `${selector}${suffix}`
      // `!important` is load-bearing: Quasar's own `.q-field--labeled .q-field__control-container`
      // states 24px at the same specificity and wins the cascade, so the composite measured 50px
      // against its sibling's 48px until the padding won.
      yield {
        [symbols.selector]: at(' .q-field__control-container'),
        'padding-top': '22px !important'
      }
      yield {
        [symbols.selector]: at(' .q-field__native'),
        'padding-top': '0 !important',
        'padding-bottom': '0 !important'
      }
    }
  ],

  // Hide the native number spinners; they overlap the suffix and the underline.
  [
    /^pet-food-number$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) =>
          `${selector}::-webkit-outer-spin-button`,
        appearance: 'none',
        margin: '0'
      }
      yield {
        [symbols.selector]: (selector) =>
          `${selector}::-webkit-inner-spin-button`,
        appearance: 'none',
        margin: '0'
      }
      yield {
        [symbols.selector]: (selector) => `${selector}`,
        '-moz-appearance': 'textfield'
      }
    }
  ],

  // The rail's rows are 30px with the group label in the overline voice; the avatar column gives up
  // Quasar's 56px minimum so an icon sits on the row's own centre line. The active row's glyph is
  // the primary ink. Both selectors carry two classes, so they are declared here in this order: the
  // active one wins by coming second, exactly as the component's style block ordered them.
  [
    /^raster-rail__dest$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) =>
          `${selector} .q-item__section--avatar`,
        'min-width': '22px',
        color: 'var(--q-on-surface-variant, currentColor)'
      }
    }
  ],
  [
    /^raster-rail__dest--active$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: (selector) =>
          `${selector} .q-item__section--avatar`,
        color: 'var(--q-primary)'
      }
    }
  ],

  // The dark theme states its tokens on `body.body--dark *`, which outranks a bare `.print-root`
  // and put a near-black surface under near-black text on every print page in a dark session
  // (measured rgb(25, 28, 28), and 1.04:1 under the card that paints from `--q-card-surface`).
  // `!important` is what puts the pin back above it, so the sheet still prints black-on-white.
  // The class is `sheet-tokens` and the selector it produces is the element's own `.print-root` —
  // the name the palette spec addresses. A rule keyed `print-root` would never run: wind4's `print`
  // variant takes the `print-` prefix (its separators include `-`) and leaves no utility behind.
  [
    /^sheet-tokens$/,
    function* (_match, { symbols }) {
      yield {
        [symbols.selector]: () => '.print-root',
        'color-scheme': 'light !important',
        '--q-surface': '#ffffff !important',
        '--q-surface-container-lowest': '#ffffff !important',
        '--q-surface-container-low': '#ffffff !important',
        '--q-surface-container': '#ffffff !important',
        '--q-surface-container-high': '#ffffff !important',
        '--q-surface-container-highest': '#ffffff !important',
        // `--q-card-surface` paints from `--q-surface-container-low`; pinned above, so the card
        // follows without a line of its own.
        '--q-background': '#ffffff !important',
        '--q-on-surface': '#1f1f1f !important',
        '--q-on-surface-variant': '#44464f !important',
        '--q-outline-variant': '#c3c6cf !important',
        '--q-on-background': '#1f1f1f !important',
        background: 'var(--q-surface) !important',
        color: 'var(--q-on-surface) !important'
      }
    }
  ],

  // The fetched markdown is the page's body voice and its headings are the hierarchy above it.
  // The markdown plugin ships its own sizes with `!important`, so the headings state theirs with
  // the same weight.
  [
    /^public-doc$/,
    function* (_match, { symbols }) {
      const at = (suffix) => (selector) => `${selector} ${suffix}`
      const body = {
        font: 'var(--q-body-large)',
        color: 'var(--q-on-surface)'
      }
      for (const part of [
        '.q-markdown--paragraph',
        '.q-markdown--list',
        'li',
        'p'
      ])
        yield { [symbols.selector]: at(part), ...body }
      yield { [symbols.selector]: at('p'), margin: '0 0 0.85rem' }
      yield {
        [symbols.selector]: at('h2'),
        margin: '1.75rem 0 0.5rem',
        font: 'var(--q-title-large) !important',
        color: 'var(--q-on-surface)'
      }
      yield {
        [symbols.selector]: at('h3'),
        margin: '1.25rem 0 0.35rem',
        font: 'var(--q-title-medium) !important',
        color: 'var(--q-on-surface)'
      }
      yield {
        [symbols.selector]: at('h4'),
        margin: '1rem 0 0.25rem',
        font: 'var(--q-title-small) !important',
        color: 'var(--q-on-surface)'
      }
      for (const list of ['ul', 'ol'])
        yield {
          [symbols.selector]: at(list),
          margin: '0 0 0.85rem',
          'padding-left': '1.25rem'
        }
      yield { [symbols.selector]: at('a'), color: 'var(--q-primary)' }
    }
  ]
]

/**
 * The two document-level declarations, which no element utility can carry:
 *
 * - Quasar renders its drawer as `.q-drawer--fixed`, an element the kit's layout owns; at mobile it
 *   spans 0..812, so it starts below the 50px app bar to keep both rows reachable (MD3: the top app
 *   bar above the navigation drawer). It is geometry, not layering — the app does not override an
 *   z-index that the preset orders.
 * - A print sheet keeps its colours: the browser drops fills and hairlines unless the document says
 *   `print-color-adjust: exact`. One statement for every print route, so it is stated once here
 *   rather than once per page.
 */
const preflights = [
  {
    getCSS: () => `
@media (max-width: 599px) {
  .q-drawer--fixed {
    top: 50px !important;
  }
}
body {
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
`
  }
]

export { preflights as appPreflights, rules as appRules }
