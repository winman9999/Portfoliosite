# Winston Fulbright Portfolio

Static portfolio featuring creative production, art direction, photography, prepress tools, and interactive projects.

## Preview locally

Run `python3 -m http.server 8080 --directory dist` from the repository root and open http://localhost:8080/. There is no runtime build, database, or required environment variable. Edit the HTML, CSS, and JavaScript in `dist/` and keep the existing asset paths intact.

## Site checks

With Python and `lxml` installed, run `python3 tools/check_site.py` to check local HTML routes, fragment links, IDs, and assets.

## Hosting

Serve `dist/` from the root of the web host and publish with HTTPS. Before pointing a production domain at the site, check legacy Squarespace paths against `dist/_redirects` and validate redirects on the chosen host. The staging copy keeps search-engine indexing disabled in the HTML and in `dist/_headers`; remove both directives when the canonical domain is ready to be indexed. No deployment or DNS setup is triggered by this repository.

The portfolio includes photography, artwork, music excerpts, and credited references. This repository does not grant permission to reuse those works.
