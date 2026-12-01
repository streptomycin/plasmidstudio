# PlasmidStudio

A browser-based plasmid map editor for molecular biology. Build, annotate, and export publication-ready circular and linear plasmid maps - no signup, no server, no dependencies.

**[plasmidstudio.app](https://plasmidstudio.app)**

![PlasmidStudio screenshot](og-image.png)

## Features

- **Circular & linear views** - toggle between layouts, both fully interactive
- **Multi-track rings** - organize features across inner and outer tracks
- **Import formats** - GenBank (.gb/.gbk), FASTA (.fa/.fasta), SnapGene (.dna), JSON
- **NCBI & AddGene fetch** - import by accession number or AddGene ID
- **Export** - SVG, PNG (configurable resolution), PDF, GenBank, JSON
- **GC content track** - sliding-window GC% plot inside the backbone
- **Restriction enzyme analysis** - 100 built-in enzymes (Type II + Type IIS) with overhang visualization
- **Restriction digest map & virtual agarose gel** - simulate single or multi-enzyme digests on circular or linear DNA with Dam/Dcm/CpG methylation sensitivity, color-coded digestion maps, virtual agarose gels (adjustable 0.5%–3.0% agarose, preset & custom DNA ladders including 1 kb Plus and 100 bp, Dark UV & Publication styles, single vs. combined lane comparison, optional uncut control), interactive fragment table with open-fragment-in-new-tab and sequence copy, and SVG/PNG/CSV export
- **Inline editing** - click any feature to edit name, color, position, label style, borders
- **Multi-tab workspace** - up to 10 plasmids open simultaneously
- **Undo/redo** - 50-level undo history
- **Share via URL** - compressed shareable links encoding the full map state
- **Dark mode** - automatic or manual theme switching
- **Keyboard shortcuts** - navigation, selection, undo/redo, export
- **Works offline** - installable as a PWA, all data stays in localStorage
- **Markers** - add labeled position markers with customizable styles

## Quick Start

PlasmidStudio is a static site - three core files (`app.html`, `plasmid.js`, `plasmid.css`) plus fonts. No build step, no package manager.

**Run locally:**

```bash
# Any static file server works
python3 -m http.server 8080
# Open http://localhost:8080/app.html
```

**Or just open `app.html` directly in a browser** - everything works from `file://` except NCBI/AddGene fetch (which requires CORS).

## Project Structure

```
app.html           Main application page
plasmid.js         All application logic (~11,700 lines, single IIFE)
plasmid.css        All styles (~2,500 lines)
index.html         Landing page
landing.css        Landing page styles
sw.js              Service worker for offline/PWA support
manifest.json      PWA manifest
offline.html       Offline / network-error fallback
impressum.html     Legal notice
datenschutz.html   Privacy policy
robots.txt         Crawler rules
sitemap.xml        Sitemap
fonts/             Self-hosted Inter (latin + latin-ext)
icons/             PWA & favicon icons (SVG + PNG)
examples/          Example plasmid maps
```

## File Formats

### Import

| Format | Extensions | Notes |
|--------|-----------|-------|
| GenBank | `.gb`, `.gbk` | Features, sequence, metadata. Multi-record files use first record. |
| FASTA | `.fa`, `.fasta` | Sequence only, no features. |
| SnapGene | `.dna` | Binary format. Features, sequence, topology. |
| JSON | `.json` | PlasmidStudio's native format. Full state including styling. |

### Export

| Format | Notes |
|--------|-------|
| SVG | Vector, transparent background (plasmid map, digestion map, virtual gel, or combined digest figure) |
| PNG | Raster, configurable resolution and background (plasmid map, virtual gel, or combined digest figure) |
| PDF | Vector via jsPDF |
| GenBank | Standard `.gb` with features and sequence |
| JSON | Full project state, re-importable |
| CSV | Restriction digest fragment table (copied to clipboard) |

## Restriction Digest & Virtual Gel

When a DNA sequence is loaded (via the built-in `pUC19` / `pET-28a(+)` templates, Sequence mode, file import, or NCBI/AddGene fetch), open the **Restriction Digest & Gel** tool from:
- The **scissors icon** in the top toolbar (or press **`D`**)
- The **Restriction Digest & Gel** button in the **Markers** tab (always visible alongside **Find Restriction Sites**)
- The **Digest** button inside **Find Restriction Sites** after selecting one or more enzymes

If the currently open plasmid only has a length and no sequence, the digest dialog offers one-click shortcuts to switch to Sequence input, import a file, or load the built-in sequence for matching templates (`pUC19`, `pET-28a(+)`).

**Capabilities:**
- **Enzyme selection** - combine one or more of the 100 built-in Type II and Type IIS enzymes (with search, cut-count filters, or one-click import from existing map RE markers)
- **Circular & linear topology** - switch between circular and linear digestion calculations, including origin-spanning sites and fragments
- **Methylation sensitivity** - toggle **Dam** (`G^mATC`), **Dcm** (`C^mCWGG`), and **CpG** (`^mCG`) methylation to completely block sensitive overlapping cut sites (and enable Dam-dependent `DpnI` cleavage), with blocked sites clearly marked on the digestion map
- **Interactive digestion map** - shows cleaved fragment arcs/bars, color-coded cut sites with collision-avoided labels, blocked methylation indicators, fragment sizes, and optional plasmid feature overlay
- **Virtual agarose gel** - realistic agarose concentration scaling (0.5%–3.0%), 7 built-in ladders (`1 kb Plus (NEB)`, `100 bp (NEB)`, `GeneRuler 1 kb Plus`, `GeneRuler 100 bp Plus`, `1 kb (NEB)`, `GeneRuler 1 kb`, `λ/HindIII`), **custom DNA ladders** (create, edit, and save custom band sets locally with 1 kb Plus and 100 bp starter templates), Dark UV and Publication (white-background) modes, Combined vs. Compare-lanes view, optional uncut control lane, and mass-weighted band intensities
- **Linked fragment table & open in new tab** - inspect fragment lengths, percentages, 1-based coordinates, 5′/3′ end enzymes and overhangs, overlapping features, and GC%; open any digested fragment in a **new PlasmidStudio tab** (with remapped feature coordinates and 5′/3′ cut-site markers, where it can be edited or saved/exported via the main Export menu) or copy its DNA sequence / CSV table
- **Export & map sync** - export the digestion map (SVG), virtual gel (SVG/PNG), or combined publication figure (SVG/PNG), or add the selected cut sites directly to the main plasmid map as markers

## Coordinates

PlasmidStudio uses **1-based inclusive** coordinates, matching the convention used by Geneious, SnapGene, and GenBank. A feature at positions 100-200 spans 101 base pairs.

## Browser Support

Works in all modern browsers (Chrome, Firefox, Safari, Edge). No IE support. Requires ES2020+ features (optional chaining, nullish coalescing).

## License

MIT - free for any use. All generated figures may be used freely in publications, presentations, theses, and commercial work.

## Author

Christopher Acatay
