# Hexarium

A botanical hexagonal pattern-matching tabletop game and print-and-play studio by **Adrian Tosca**.

## What's Inside

- **57-Card Hexagonal Deck**: Built from a projective plane of order 5 (`PG(2, 5)`) plus 27 non-rotational rearranged twins across **31 botanical illustrations** (6 symbols per card).
- **88 Game Tokens**: Printable hexagonal tokens (62 flora + 26 score tokens) with matching front and back artwork.
- **12 Game Modes**: Complete rules with player counts, estimated play times, and visual geometry diagrams—8 Classic Bloom modes plus 4 Botanical Foliage modes.
- **Print-Ready PDF Export**: Generates A4 or US Letter print packs including a printing & assembly guide, cover page, card sheets (spaced or honeycomb), duplex foliage card backs, token sheets, and the rulebook — supporting both manual and automatic duplex printers.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## GitHub Pages Deployment

Pushing to `main` automatically builds and publishes the site via `.github/workflows/deploy-pages.yml`. In your GitHub repository, enable deployment once under **Settings → Pages → Source: GitHub Actions**.
