# Vercel deployment

This repository is the static source for the Vercel project `portfolio-website`. The public portfolio is at [amoghtoshniwal.tech](https://amoghtoshniwal.tech/). The branch `new-website` is a preview. Production remains on `main` until the release.

## Project settings

- Use the **Other** framework preset and the repository root. Serve the static files directly. No build command, package installation or API key is required.
- Keep `vercel.json` at the root. Each project and research directory contains its own `index.html`. Keep directory URLs ending in a slash and the Google verification file accessible at its original `.html` path.
- The activity calendar uses GitHub’s public contributions file. The content security policy permits that request. The site falls back to its local snapshot when offline.

## Release checks

Vercel previews require sign-in. All canonical URLs, sharing images, structured data and sitemap entries use the public production origin, including in previews.

Once the new version is in production, check that `/robots.txt` points to `/sitemap.xml`, that all eight listed URLs return their own page with HTTP 200, and that `/offset/images/social.jpg` loads. Submit the sitemap to the production Search Console property only after these checks pass.

For a future change of public domain, update the origin in the eight HTML files, `robots.txt` and `sitemap.xml` together. Preserve the corresponding page paths when configuring redirects.
