---
'@petboarding/api': patch
'@petboarding/app': patch
---

A deployment's language now reaches the page, and the language has to be one it ships

The app's layout seeded its locale at Quasar's `en-US` and loaded a language only from a `watch`
that never fired, so the `LANG` it fetches from the server was ignored and the page stayed English.
The router guard now loads the deployment's strings before the first render, server render included.

`VITE_LANG` must be a full supported locale — `nl-NL` or `en-US` — and the api refuses to start on
anything else:

```
VITE_LANG="nl" is not a supported locale. Set VITE_LANG to one of: nl-NL, en-US
```

A base code used to be tolerated in some places and missing in others: the app's string files, the
language bundles and `@modular-api/fastify-oidc`'s `lang/<code>.js` import all key off the full locale,
so `nl` rendered English and then crashed the oidc import. Unset still means `en-US`.
