# owlos

Landing page for [www.owlos.dev](https://www.owlos.dev), hosted on Cloudflare Workers.

- Website files go in `public/`. Everything in that folder is published, and nothing outside it is.
- The site has two languages: English in `public/index.html` and Indonesian in `public/id/index.html`. Change both when you edit the content.
- `public/smart-rate.js` runs the OwlOS Smart Rate animation. Its drawing and text are in both HTML files, and the timing is at the top of the script.
- `src/index.js` updates the OwlOS-OSR and OwlOS-MSR sysupgrade links from `osr/latest.json` and `v0.5/latest.json` on `dl.owlos.dev`. If one can't be read, visitors get the link written in the HTML.
- Initramfs links, the OwlOS-UI links and the OwlOS-OSR user manual links are fixed. Change them in both HTML files.
- `wrangler.jsonc` holds the Cloudflare deploy settings.
- Don't add firmware images here. They are hosted on `dl.owlos.dev`.

Preview locally with `npx wrangler dev`.
