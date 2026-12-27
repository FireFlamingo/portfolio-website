# Amogh Toshniwal — portfolio

This branch contains the static portfolio. Serve the repository root over HTTPS. No build step or API key is required.

- Serve `index.html`, `offset/`, `projects/`, `research/`, `robots.txt` and `sitemap.xml`.
- Serve each subdirectory’s `index.html` at its trailing-slash URL. The project and research pages have their own HTML.
- Keep the existing Google verification file at the root for the account that issued it.
- Vercel uses `vercel.json`. Netlify and Cloudflare Pages use `_headers`. The contribution calendar fetches the public activity file from GitHub and falls back to a local snapshot.

## Changing the public domain

The canonical origin is currently `https://amogh-toshniwal-offset.amogh-cybersec.chatgpt.site`. When the new domain is ready, replace that origin in all eight HTML files, `robots.txt` and `sitemap.xml`. This updates canonical links, sharing previews, structured data and discovery URLs together.

Check that each sitemap URL returns the correct page with HTTP 200, that the sharing image loads from `/offset/images/social.jpg`, and that the résumé opens. Verify the new property in Search Console and submit its sitemap. Keep any permanent redirects aligned with the canonical URLs.
