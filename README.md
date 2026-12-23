# owlos

Landing page for [www.owlos.dev](https://www.owlos.dev), hosted on Cloudflare Workers.

- Website files go in `public/`. Everything in that folder is published, and nothing outside it is.
- `wrangler.jsonc` holds the Cloudflare deploy settings.
- Don't add firmware images here. They are hosted on `dl.owlos.dev`.

Preview locally with `npx wrangler dev`.
