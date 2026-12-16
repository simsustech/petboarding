import { toQuasarLocale } from '../configuration.js'

/**
 * The `<html lang>` attribute of a Dutch page.
 *
 * Quasar writes it from its pack's `isoName`, which is the base code (`nl`), and a server-rendered
 * page carried its default `en-US` whatever `VITE_LANG` said (measured: the attribute stayed `en-US`
 * on an `nl-NL` deployment, in the rendered HTML and after hydration — an accessibility and SEO
 * attribute, not the page's language). The deployment's locale is known to the server, so the
 * template gets it once it has been rendered.
 *
 * The attribute comes out of the template unquoted (`lang=en-US`), so both shapes are replaced.
 */
export default async function ({ html }: { html: string }) {
  const locale = toQuasarLocale(process.env.VITE_LANG) ?? 'en-US'

  return html.replace(/<html([^>]*)>/, (_tag, attributes: string) => {
    const quoted = /\slang=("[^"]*"|'[^']*'|[^\s>]+)/
    const withLang = quoted.test(attributes)
      ? attributes.replace(quoted, ` lang="${locale}"`)
      : `${attributes} lang="${locale}"`
    return `<html${withLang}>`
  })
}
