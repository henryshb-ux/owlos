# owlos

Landing page for [www.owlos.dev](https://www.owlos.dev), hosted on Cloudflare Workers.

- Website files go in `public/`. Everything in that folder is published, and nothing outside it is.
- The site has two languages: English in `public/index.html` and Indonesian in `public/id/index.html`. Change both when you edit the content.
- `wrangler.jsonc` holds the Cloudflare deploy settings.
- Don't add firmware images here. They are hosted on `dl.owlos.dev`.

Preview locally with `npx wrangler dev`.
