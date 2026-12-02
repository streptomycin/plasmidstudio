# PlasmidStudio

A browser-based plasmid map editor for molecular biology. Build, annotate, and export publication-ready circular and linear plasmid maps - no signup, no server, no dependencies.

**[plasmidstudio.app](https://plasmidstudio.app)**

![PlasmidStudio screenshot](og-image.png)

## Features

- **First-class Circular & Linear DNA topology** - toggle **Circular** vs **Linear** topology per tab (or start a **Blank Linear DNA / PCR Product** directly from `+ New`) to analyze PCR products, gBlocks, digested fragments, and cloning intermediates with true non-wrapping linear coordinates, `5′`/`3′` map end labels, `Lin` tab badges, accurate linear MW (`N−1` phosphodiester bonds), GenBank `LOCUS ... linear` & SnapGene `.dna` linear round-trip, and linear-aware RE sites, primers, ORFs, motif search, and Sanger alignment
- **Circular, linear & interactive sequence views** - switch between circular map (`L`), linear map, and pixel-aligned double-stranded **Sequence View** (`S` / `Ctrl+F`) with `60/80/100/120/150 bp/row` plus dynamic **Fit window** width (`>100 bp/row`), exact-column CDS & full 6-frame (`+1..+3, −1..−3`) translations, unique restriction sites, primer tracks, multi-line directional feature bars with continuation arrows, drag selection (live bp, GC%, Tm + quick feature/primer/origin actions), and DNA (IUPAC) / 6-frame protein motif search
- **Multi-track rings** - organize features across inner and outer tracks
- **Import formats** - GenBank (.gb/.gbk), FASTA (.fa/.fasta), SnapGene (.dna), JSON
- **NCBI & AddGene fetch** - import by accession number or AddGene ID
- **Export** - SVG, PNG (configurable resolution), PDF, GenBank (`.gb`), **SnapGene (`.dna`)**, JSON
- **GC content track** - sliding-window GC% plot inside the backbone
- **Restriction enzyme analysis** - 100 built-in enzymes (Type II + Type IIS) with overhang visualization
- **Restriction digest map & virtual agarose gel** - simulate single or multi-enzyme digests on circular or linear DNA with Dam/Dcm/CpG methylation sensitivity, color-coded digestion maps, virtual agarose gels (adjustable 0.5%–3.0% agarose, preset & custom DNA ladders including 1 kb Plus and 100 bp, Dark UV & Publication styles, single vs. combined lane comparison, optional uncut control), interactive fragment table with open-fragment-in-new-tab and sequence copy, and SVG/PNG/CSV export
- **Whole-plasmid sequence tools** - reverse complement the entire plasmid (sequence, features, markers, and primers) or choose any base to become position 1 (circular origin shift), with full undo support
- **Primers & binding visualization** - dedicated **Primers** tab storing 5′→3′ oligo sequences (including IUPAC degenerate bases) with SantaLucia (1998) nearest-neighbor Tm, GC%, 3′-anchored exact + configurable **mismatch & gap-tolerant** auto-binding (ideal for SDM primers with internal substitutions or insertions/deletions), 3-line mismatch/gap alignment previews, and directional primer arrows with 5′ overhang tail flags on circular, linear, and sequence maps
- **Dedicated Cloning sidebar tab & Cloning Studio (NEB HiFi / Gibson, Golden Gate, Restriction Cloning & Mutagenesis)** - dedicated **Cloning** tab right next to **Features / Markers / Primers** (or press `C`) launching multi-fragment assembly (circular plasmids or **linear stitched intermediates** from open tabs or pasted DNA, including **Already Linear** PCR/fragment inputs), automatic primer design & user-primer testing, classic 1/2-enzyme restriction ligation (with compatible non-identical overhang / hybrid-scar detection and dephosphorylation warnings), and Q5 / QuikChange site-directed mutagenesis, with interactive circular or linear assembly previews, primer order table (TSV), and one-click open construct in a new tab
- **Codon Usage, Optimizer & Silent Restriction Sites** - analyze CAI, GC3%, rare codons, MW (kDa), and pI across 7 host organisms (*E. coli*, Human, CHO, Yeast, Mouse, Fly, *Arabidopsis*), 1-click codon optimization with Type IIS domestication (`BsaI`/`BsmBI`/`BbsI`/`SapI`) and homopolymer avoidance, and silent restriction site introduction/removal (undoable)
- **Detect Common Features (`F`) & 6-Frame ORF Finder** - one-click detection across **any open circular or linear DNA sequence** from the top toolbar (`F`) or Features tab using a built-in **98-part canonical biological feature library** (bacterial/mammalian resistances, origins, promoters, fluorescent reporters `EGFP`/`mCherry`/`TurboGFP`, affinity tags, protease cleavage sites, 2A peptides, recombination sites, terminators/poly(A), and sequencing primers) with ≥85%–100% SNP-tolerant matching, category/name filtering, target-tab selector, and 6-frame ORF scanning (MW kDa & pI)
- **Sanger Alignment & `.ab1` Chromatogram Viewer (`A`)** - drop `.ab1` traces or `.fasta`/`.fastq`/`.seq` reads to auto-orient and align across circular plasmids, inspect SNPs/indels with CDS protein impact (silent/missense/nonsense/frameshift), and view synchronized 4-color fluorescence chromatogram traces with Phred quality bars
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
app.html           Main application page (~2,030 lines)
plasmid.js         All application logic (~18,640 lines, single IIFE)
plasmid.css        All styles (~3,215 lines)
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

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `L` | Toggle circular / linear map view (circular plasmids) |
| `S` | Toggle interactive double-stranded **Sequence View** |
| `Ctrl/Cmd + F` | Open Sequence View & focus DNA (IUPAC) / 6-frame protein motif search |
| `F` | Open **Detect Common Features & 6-Frame ORF Finder** (for any open DNA sequence) |
| `D` | Open **Restriction Digest & Virtual Agarose Gel** |
| `C` | Open **Cloning Studio** (NEB HiFi, Golden Gate, Restriction, Mutagenesis) |
| `U` | Open **Codon Usage, Optimizer & Silent Restriction Sites** |
| `A` | Open **Sanger Alignment & `.ab1` Chromatogram Viewer** |
| `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` | Undo / Redo (50-level history) |
| `Ctrl/Cmd + S` or `Ctrl/Cmd + E` | Open Export menu |

## File Formats

### Import

| Format | Extensions | Notes |
|--------|-----------|-------|
| GenBank | `.gb`, `.gbk` | Features, primers (`primer_bind`), sequence, circular/linear `LOCUS` topology, metadata. Multi-record files use first record. |
| FASTA | `.fa`, `.fasta` | Sequence only, no features. |
| SnapGene | `.dna` | Binary format. Features, primers, sequence, circular/linear topology. |
| Sanger Trace / Reads | `.ab1`, `.fastq`, `.seq`, `.fasta` | Imported inside Sanger Alignment (`A`) for alignment, variant calling, and 4-color chromatogram viewing. |
| JSON | `.json` | PlasmidStudio's native format. Full state including topology, primers, history, and styling. |

### Export

| Format | Notes |
|--------|-------|
| SVG | Vector, transparent background (plasmid/linear map, digestion map, virtual gel, or combined digest figure) |
| PNG | Raster, configurable resolution and background (plasmid/linear map, virtual gel, or combined digest figure) |
| PDF | Vector via jsPDF |
| GenBank | Standard `.gb` with circular/linear `LOCUS` topology, features, bound `primer_bind` annotations, history `COMMENT`s, and sequence |
| SnapGene | Binary `.dna` file with sequence, circular/linear topology flag, notes/history, features, and primers (compatible with SnapGene Viewer) |
| JSON | Full project state (including topology, primers, and history), re-importable |
| CSV / TSV | Restriction digest fragment table (CSV) and Cloning Studio primer order table (TSV) copied to clipboard |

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

## Sequence Tools, Primers & Cloning Studio

### Topology, Origin & Reverse Complement
- **Circular vs. Linear Topology**: Switch any construct between **Circular** and **Linear** under **Plasmid → Topology**, or create a **Blank Linear DNA / PCR Product** directly from **`+ New`**. Linear tabs show a `Lin` badge and `5′`/`3′` map ends, disable circular-only ring views and origin shifting, and perform non-wrapping restriction, primer, ORF, motif, digest, and Sanger analyses.
- **Set Position 1 (Origin Shift)**: On circular plasmids under **Plasmid → Origin & Strand**, enter any base number and click **Set Pos 1** (or right-click any feature → **Set origin (Pos 1) here**) to rotate the sequence, features, markers, and primers so that base becomes position 1.
- **Reverse Complement**: Click **Reverse Complement Plasmid / Sequence** to reverse-complement the full DNA sequence (circular or linear) and automatically invert all feature coordinates/strands, marker positions, and primer bindings. Both operations are fully undoable (`Ctrl+Z`).

### Primers Tab & Visualization
- Open the **Primers** tab in the sidebar to add 5′→3′ primer sequences—including IUPAC degenerate codes (`R/Y/S/W/K/M/B/D/H/V/N`)—or import existing primers automatically from **SnapGene `.dna`** and **GenBank `.gb`/`.gbk`** `primer_bind` annotations.
- Automatically computes **SantaLucia (1998) nearest-neighbor Tm** (50 mM Na⁺, 500 nM oligo), **GC%**, and **3′-anchored binding sites** (including non-annealing 5′ tails/overhangs on circular and linear sequences).
- **Mismatch & Gap-Tolerant Binding**: Toggle **Allow mismatches & gaps** (with configurable **Max mm** and **Max gaps**) to locate primers containing internal substitutions, small insertions/deletions (e.g., Q5 / QuikChange SDM primers), or mismatches near the 3′ end while keeping genuine 5′ cloning overhangs cleanly separated. Displays amber `mm`/`gap` badges, dashed map arrows, and 3-line alignment diagrams in tooltips and inline primer details.
- Renders primers directly on **circular**, **linear**, and **sequence** views as directional arrows with tilted dashed 5′ tail flaps when overhangs are present, with interactive hover tooltips, live inline editing, visibility toggles, URL share-link preservation, and GenBank `primer_bind` round-trip export.

### Cloning Studio (`Cloning` sidebar tab or `C`)
- **Dedicated Cloning Sidebar Tab**: Located right alongside **Features**, **Markers**, and **Primers** with active construct context (`Circular` / `Linear` pill), 1-click launchers for **NEB HiFi / Gibson**, **Golden Gate**, **Restriction Cloning**, and **Mutagenesis (SDM)**, **Design / Test Primers** shortcuts, a live **Last Assembly** summary card, and companion links to **Codon Optimizer (`U`)** and **Sanger Alignment (`A`)**.
- **NEB HiFi / Gibson Assembly**:
  - Supports **multi-fragment circular OR linear assembly** (choose **Output: Circular Plasmid** or **Linear Fragment** for PCR/cloning intermediates; backbone/fragment 1 + 1 to 6 inserts sourced from open tabs—full sequence, feature, or custom range—or pasted DNA).
  - Fragment 1 / backbone can be prepared by **PCR amplification**, **Already Linear (PCR / Fragment)** (no backbone PCR primers needed; overlaps added onto adjacent insert primers), or **restriction digest** (1 or 2 enzymes).
  - **Design Primers**: generates primers targeting configurable annealing Tm (default 60 °C, SantaLucia 1998) and overlap length (default 20 bp, balanced or on-insert placement); linear output omits closing-junction tails on outer `5′` and `3′` primers.
  - **Test User Primers**: paste your own primers (or pick saved primers / pre-fill from designed primers) to run in silico PCR and verify pairwise terminal homology overlaps across every junction.
- **Golden Gate Assembly**:
  - Supports Type IIS enzymes (`BsaI`, `BsmBI`, `Esp3I`, `BbsI`, `BpiI`, `SapI`, `BspQI`, `AarI`), warns on internal sites, and supports PCR-amplified, already-linear, and Type IIS-digested backbones as well as **Circular Plasmid** or **Linear Fragment** intermediate outputs.
  - **Design Primers**: selects unique non-palindromic high-fidelity fusion overhangs (editable per junction) and builds complete primers with color-coded `5′ spacer | Type IIS site | spacer | overhang | annealing core`.
  - **Test User Primers**: runs in silico PCR + exact Type IIS cleavage + sticky-end compatibility verification across all junctions (including outer single-site linear fragments).
- **Classic Restriction Cloning**:
  - 1- or 2-enzyme vector/insert ligation supporting both **PCR with RE site tails** and **direct insert digestion**, with compatible non-identical overhang detection (e.g., `BamHI`/`BglII`, `XbaI`/`SpeI` hybrid scars), internal cut-site warnings, and single-cut/blunt dephosphorylation alerts.
- **Site-Directed Mutagenesis (SDM)**:
  - Designs **Q5 Back-to-Back (non-overlapping)** or **QuikChange (overlapping)** primers for **CDS amino acid mutations** (e.g., `K42A`, `H123*`, auto-selecting optimal codons on either strand) or **direct DNA substitutions, insertions, and deletions**, remapping features and preserving template topology.
- **Output**: Interactive circular or linear assembled construct preview, per-junction pass/warn/fail diagnostics, copyable primer order table (TSV), and **Open in New Tab** (preserving circular or linear topology, remapped features, junction markers, and attached primers).

## Fork Modifications & Changelog

This fork extends upstream PlasmidStudio (`262ab15`) with SnapGene-inspired molecular biology, visualization, and cloning workflows. **All new features and modifications in this fork were vibe coded with Gemini 4 Neon High.**

### Complete List of Modifications & Additions

1. **Detect Common Features for Any Open DNA Sequence (`v1.2.0`)**
   - **Expanded 98-Part Canonical Feature Database** (`plasmid.js`): Expanded `COMMON_FEATURES_DB` from ~50 to **98 verified biological parts** adding `NeoR/KanR`, `PuroR`, `ZeoR/BleoR`, `SpecR (aadA)`, `p15A ori`, `SV40 ori`, `bom`, `lacUV5`, `trc`, `T5`, `T7 lac`, `araBAD`, `SV40`, and human `U6` promoters, `EGFP` and `mCherry` reporters, `WPRE`, `CAP binding site`, `RBS (Shine-Dalgarno)`, `Kozak consensus`, `attL1`/`attL2`, `lox2272`, `His8`/`His10`, `3xFLAG`, `V5`, `T7-tag`, `Thrombin`/`HRV 3C`/`Factor Xa`/`Enterokinase` cleavage sites, `E2A`/`F2A`, `c-Myc NLS`, `bGH poly(A)`, and 17 common sequencing primers.
   - **Short-Motif SNP Tolerance & Broad Matching** (`plasmid.js`): Upgraded `detectCommonFeatures()` so both short motifs (`≤32 bp`) and long CDS/origins support `100%`, `≥95%`, `≥90%`, and `≥85%` SNP-tolerant matching across circular and linear DNA.
   - **Always-Accessible Multi-Tab Detection UI** (`app.html`, `plasmid.js`): Added a top toolbar button (`#toolbar-annotate`, shortcut **`F`**), always-visible **Detect Common Features** & **Find ORFs** quick buttons above `#feature-list`, a **Target Sequence** selector (`#ann-target-tab`) to scan and annotate **any open circular or linear DNA tab**, plus category (`#ann-type-filter`) and live name search filters.

2. **Sequence View Pixel-Grid Alignment, Multi-Line Feature Arrows, Window-Width Auto-Fit & Mismatch/Gap-Tolerant Primer Binding (`c4c375f`)**
   - **Exact Pixel-Column Sequence Alignment** (`plasmid.css`, `plasmid.js`): Replaced font-dependent `ch` positioning across Sequence View layers with a shared fixed `--seq-col: 9px` nucleotide column grid so every base, CDS amino acid, full **6-frame (`+1..+3`, `−1..−3`)** translation, unique restriction site tag, primer bar, and feature bar aligns cleanly underneath its exact nucleotide column with zero horizontal drift.
   - **Multi-Line Feature Directionality & Continuation Indicators** (`plasmid.css`, `plasmid.js`): Features spanning multiple rows now display dashed continuation seams and directional chevrons (`»` for forward, `«` for reverse, `⋯` for undirected) on continued edges, plus pointed CSS `clip-path` arrowheads (`▸` / `◂`) at the true 3′ terminating end.
   - **Window-Width Auto-Fit & Wider Row Densities** (`app.html`, `plasmid.js`): Expanded `#seq-opt-bpr` with `120 bp/row`, `150 bp/row`, and **`Fit window`** (`auto`), dynamically calculating bp/row from container width via `ResizeObserver` (`>100 bp/row` on wide screens, rounded cleanly to 10 bp multiples).
   - **Mismatch, Gap & IUPAC-Tolerant Primer Binding** (`app.html`, `plasmid.css`, `plasmid.js`): Upgraded `findPrimerBindings()` with seed-and-extend semi-global affine-gap alignment and full IUPAC ambiguity matching, configurable via **Allow mismatches & gaps** (`Max mm` / `Max gaps`) in the Primers tab; preserves non-matching 5′ cloning tails, displays `mm`/`gap` badges, dashed map strokes, and 3-line alignment diagrams in tooltips and inline primer editing, and provides approximate-hit diagnostics in `simulatePCR()`.

3. **First-Class Linear DNA Topology, Linear Cloning Intermediates & Dedicated `Cloning` Sidebar Tab (`02d5d64`)**
   - **Linear / Circular Topology Option** (`app.html`, `plasmid.css`, `plasmid.js`): Added explicit **Topology (`Circular | Linear`)** control in the Plasmid settings panel and a **Blank Linear DNA / PCR Product** entry in the `+ New` modal, decoupled from display layout (`viewMode`). Linear tabs display a `Lin` badge and `5′`/`3′` map end markers, guard circular-only ring/origin-shift actions, allow Reverse Complement, calculate exact linear dsDNA MW (`N−1` phosphodiester bonds), round-trip cleanly via GenBank (`LOCUS ... linear`) and SnapGene `.dna` (topology bit `0x00`), and run non-wrapping analyses across Restriction Sites, Digest & Gel, Primers, Sequence View, Motif Search, ORFs, Auto-Annotate, Silent Sites, and Sanger Alignment.
   - **Linear Intermediates in Cloning Studio** (`app.html`, `plasmid.js`): Added **Already Linear (PCR / Fragment)** backbone preparation and an **Output Topology (`Circular Plasmid | Linear Fragment`)** selector for NEB HiFi and Golden Gate (both Design Primers and Test User Primers), with a dedicated linear multi-segment assembly SVG preview and linear-tab opening.
   - **Dedicated `Cloning` Sidebar Tab** (`app.html`, `plasmid.css`, `plasmid.js`): Moved Cloning Studio out of the toolbar and Primers tab into a dedicated 4th sidebar tab (`Features | Markers | Primers | Cloning`) featuring active construct context, 4 method cards (`NEB HiFi`, `Golden Gate`, `Restriction`, `Mutagenesis`), quick Design/Test launchers, live **Last Assembly** card, and companion links (`Codon Optimizer`, `Sanger Alignment`) while keeping shortcut `C`.

4. **UI Layout, Button Sizing, Responsive Toolbar & Sequence View Polish (`cb22d31`)**
   - **Button & Modal Consistency** (`app.html`, `plasmid.css`): Fixed `.btn-sm` inheriting `width: 100%` from `.btn-primary`/`.btn-secondary` (restoring compact inline button sizing across modals and sidebar action bars), and standardized all tool modal headers (`Codon`, `Auto-Annotate`, `Sanger`, `Cloning`, `Digest`) onto the shared `.digest-header` layout.
   - **Two-Tier Responsive Toolbar Overflow** (`app.html`, `plasmid.css`, `plasmid.js`): Grouped tool icons cleanly into `.toolbar-tools-items` and `.toolbar-overflow-items` so the top toolbar stays unobstructed on narrower viewports while preserving full access via the `⋮` overflow menu.
   - **Sequence View Readability** (`app.html`, `plasmid.css`, `plasmid.js`): Set default Sequence View density to `60 bp/row` and fixed restriction enzyme badge horizontal spacing to eliminate label collisions.

5. **Quick RE Presets, Protein/dsDNA Molar Calculator, Provenance History & SnapGene `.dna` Export (`12a837b`)**
   - **Quick RE Display Presets** (`app.html`, `plasmid.js`): One-click **Unique 1-Cutters**, **Common 6-Cutters**, and **Clear RE** preset buttons directly inside the Markers tab (preserving cut-site overhang tooltip diagrams).
   - **Protein Properties & dsDNA Molar Calculator** (`plasmid.js`): CDS feature tooltips display **MW (kDa)**, **pI**, and **$\varepsilon_{280}$ extinction coefficient**; Plasmid Statistics popover adds **dsDNA MW**, **1 µg → pmol**, **50 fmol → ng**, and a live **ng ↔ pmol** converter.
   - **Cloning History / Provenance Log** (`plasmid.js`): Persists a timestamped edit/cloning trail across digest fragments, Cloning Studio constructs, reverse complement, origin shifts, codon optimizations, and auto-annotation—viewable in Plasmid Stats and exported as GenBank `COMMENT` lines.
   - **SnapGene `.dna` Binary Export** (`app.html`, `plasmid.js`): Exports standard binary `.dna` files (DNA sequence, topology, notes, features, and primers XML blocks) directly from the Export menu.

6. **Sanger Sequencing Alignment & `.ab1` Chromatogram Viewer (`3e25acb`)**
   - **Pure-JS ABIF (`.ab1`) & Text Read Parser (`A` or toolbar trace icon)** (`app.html`, `plasmid.js`, `plasmid.css`): Parses binary Applied Biosystems `.ab1` files (`FWO_`, `DATA9–12`, `PBAS`, `PLOC`, `PCON`, `SMPL`) as well as `.fasta`/`.fastq`/`.seq` reads and pasted sequences, with optional Q<20 end trimming.
   - **Circular/Linear Banded Aligner & Variant Impact**: Auto-detects forward/reverse strand, aligns across circular origins (or linear coordinates) via k-mer anchoring + banded semi-global DP, calls SNPs/insertions/deletions with Phred quality, and classifies CDS translation effects (Silent, Missense, Nonsense, Frameshift).
   - **4-Color Chromatogram & Coverage UI**: Read coverage strip, clickable variant jump table, and zoomable/gain-adjustable 4-channel SVG chromatogram (`A/C/G/T`, auto-flipped and dye-complemented for reverse reads).

7. **Cloning Studio Expansion: Classic Restriction Cloning & Site-Directed Mutagenesis (`b9f038c`)**
   - **Classic Restriction Cloning (`C` → Restriction)** (`app.html`, `plasmid.js`): 1- or 2-enzyme vector/insert ligation supporting both PCR amplification with RE site tails and direct insert digestion; verifies exact 5′/3′/blunt overhang compatibility including compatible non-identical overhangs (e.g., `BamHI`/`BglII`, `XbaI`/`SpeI`) with hybrid-scar alerts, internal-site warnings, and single-cut/blunt dephosphorylation reminders.
   - **Site-Directed Mutagenesis (`C` → Mutagenesis)** (`app.html`, `plasmid.js`): Supports **Q5 Back-to-Back (non-overlapping)** and **QuikChange (overlapping)** primer design for either **CDS amino acid mutations** (e.g., `V42A`, `H123*`, auto-picking optimal codons on either strand) or **direct DNA substitutions, insertions, and deletions**, remapping features/markers and opening the mutated construct in a new tab.

8. **ORF Finder & Auto-Annotate Common Features (`ce53d59`)**
   - **Auto-Annotate Common Features** (`app.html`, `plasmid.js`): Curated library of ~50 canonical plasmid features (origins, antibiotic resistances, bacterial/mammalian promoters, reporters/genes, affinity tags, 2A peptides, recombination sites, terminators, and common sequencing primers) with fast seed-and-extend matching (100% / ≥95% / ≥90% identity), circular/linear support, overlap detection, and optional import of matched primer sites directly into the Primers tab.
   - **6-Frame ORF Finder**: Circular/linear 6-frame ORF scanner with configurable minimum length (aa), `ATG`-only or bacterial (`ATG/GTG/TTG`) start codons, nested ORF toggle, predicted MW (kDa) & pI, editable names, and 1-click undoable batch add as CDS features.

9. **Interactive Sequence View & DNA/Protein Motif Search (`b420ed1`)**
   - **Sequence View (`S` or toolbar sequence button)** (`app.html`, `plasmid.js`, `plasmid.css`): Virtualized double-stranded DNA view (60/80/100 bp per row) displaying unique restriction sites, bound primers, stacked feature bars, and inline CDS or 6-frame amino acid translations.
   - **Click/Drag Base Selection**: Live coordinate, length, GC%, SantaLucia Tm, and AA readout with 1-click **+ Feature**, **+ Primer (Fwd/Rev)**, **Set Pos 1**, and **Copy DNA / RevComp / AA**.
   - **Motif Search (`Ctrl/Cmd+F`)**: Search both strands (with circular origin wrap or linear bounds) with IUPAC ambiguity codes (`R/Y/S/W/K/M/B/D/H/V/N`) or 6-frame translated protein motifs (with `X` wildcard) and jump between highlighted hits.

10. **Codon Usage, Codon Optimizer & Silent Restriction Site Tool (`8efe328`)**
    - **Codon Usage Inspector (`U` or feature right-click → Codon Usage & Optimize…)** (`app.html`, `plasmid.js`, `plasmid.css`): Sharp & Li (1987) CAI, GC/GC3%, rare-codon heatmap with interactive click-to-swap synonymous codons, MW (kDa) & pI, and grouped synonymous usage table across 7 hosts (*E. coli* K-12, *H. sapiens*, CHO, *S. cerevisiae*, *M. musculus*, *D. melanogaster*, *A. thaliana*).
    - **1-Click Codon Optimizer**: Balanced high-CAI or Max-CAI strategies guaranteeing 100% identical protein translation, with optional domestication of internal Type IIS / common restriction sites (`BsaI`, `BsmBI`, `BbsI`, `SapI`, `EcoRI`, `BamHI`, `HindIII`, `XhoI`, `NotI`), homopolymer avoidance, GC window balancing, codon diff preview, and undoable **Apply to Plasmid**.
    - **Silent Restriction Site Editor**: Scans any CDS for existing restriction sites removable silently and new 6+ bp unique restriction sites introducible silently without changing any amino acid, with 1-click undoable apply.

11. **Sequence Tools, Primers & Cloning Studio (`9d700e6` / `v1.1.0`)**
    - **Whole-Plasmid Origin & Strand Tools** (`app.html`, `plasmid.js`, `plasmid.css`): Added **Reverse Complement Plasmid** and **Set Position 1 (Origin Shift)** controls in the Plasmid panel and feature right-click context menu, keeping sequence, features, markers, primers, and undo history synchronized.
    - **Dedicated Primers Tab & Map Visualization** (`app.html`, `plasmid.js`, `plasmid.css`): Added a dedicated `Primers` sidebar tab with SantaLucia (1998) nearest-neighbor Tm, GC%, 3′-anchored auto-binding with 5′ tail detection, directional arrow + 5′ tail flap rendering on circular and linear SVGs, live inline editing, SnapGene `.dna` / GenBank `primer_bind` import & export, and URL share-link persistence.
    - **Cloning Studio — NEB HiFi (Gibson) & Golden Gate** (`app.html`, `plasmid.js`, `plasmid.css`): Added `#cloning-modal` (shortcut `C`) supporting multi-fragment assembly (vector + 1–6 inserts from open tabs or pasted DNA), automatic primer design, user-designed primer testing (in silico PCR + homology/Type IIS ligation verification), interactive assembly preview SVG, copyable TSV primer order table, and **Open Assembled Plasmid in New Tab**.
    - **Landing Page & PWA Cache** (`index.html`, `sw.js`, `README.md`): Updated landing metadata and bumped the Service Worker cache version.

12. **Restriction Digestion Map & Virtual Agarose Gel (`46181b3`)**
    - **Digest & Virtual Gel Engine** (`app.html`, `plasmid.js`, `plasmid.css`): Added `#digest-modal` (shortcut `D`) with circular/linear multi-enzyme digestion, Dam/Dcm/CpG complete methylation blocking (plus Dam-dependent `DpnI`), interactive digestion map, virtual agarose gel (0.5%–3.0% agarose, Dark UV & Publication themes, 7 built-in ladders + custom DNA ladders stored in `localStorage` with 1 kb Plus / 100 bp starters), fragment table with **Open Fragment in New Tab**, and SVG/PNG/CSV export.
    - **Built-in Template Sequences** (`plasmid.js`): Embedded full reference DNA sequences for `pUC19` and `pET-28a(+)` and kept `Find Restriction Sites` and `Restriction Digest & Gel` always accessible in the Markers tab.

## Coordinates

PlasmidStudio uses **1-based inclusive** coordinates, matching the convention used by Geneious, SnapGene, and GenBank. A feature at positions 100-200 spans 101 base pairs.

## Browser Support

Works in all modern browsers (Chrome, Firefox, Safari, Edge). No IE support. Requires ES2020+ features (optional chaining, nullish coalescing).

## License

MIT - free for any use. All generated figures may be used freely in publications, presentations, theses, and commercial work.

## Developers

- **Christopher Acatay** — Original Author of PlasmidStudio
- **Roenick Olmo** — Fork Developer (new molecular biology, digestion, primer, and cloning features vibe coded with **Gemini 4 Neon High**)
