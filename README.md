# saishōgen

A handy tool for interactive bioinformatics sequence viewing and alignment result viewing — right in your browser.
Built with Svelte + Vite. Works on desktop and mobile (the layout adapts automatically).

## Getting Started

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (e.g. `http://localhost:5173`).

> **Tip:** Start with the pre-loaded samples! Use **Load Samples** (sidebar on desktop,
> inside *File Input & Source* on mobile) to try the app instantly — no file needed.

## Try It Online

A hosted version is available at **[sav-navy.vercel.app](https://sav-navy.vercel.app)** — no setup required.

## Using the App

1. **Load data** — Upload a file (FASTA, ClustalW `.aln`, EMBOSS `.water`) or pick a
   pre-loaded sample. Nothing is loaded at launch; you choose what to view.
2. **Sequence Viewer** — Browse a single sequence as pastel-colored tiles.
   Tap tiles or drag the selection slider to pick a region; the selected residues
   show in the *Selected region* card with a copy button.
3. **Alignment (MSA)** — View pairwise alignments block by block with
   consensus notation (`|` identical, `:` strongly conserved, `.` weakly conserved),
   plus identity, similarity, gaps and alignment score.
4. **Search** — Type a motif in the search bar: matches highlight in alignments,
   and in the Sequence Viewer a match becomes the selection directly.
5. **Insights** — Statistics for whatever is loaded (alignment metrics or
   sequence info like GC content, melting temperature, molecular weight).
6. **Legends** — Color reference for all amino acids and nucleotides (A, T, G, C, U).

## Features

- 🌗 Dark / light mode toggle (saved between visits)
- 📱 Responsive: dedicated mobile layout with liquid-glass bars
- 🔒 100% client-side — your sequences never leave the browser

> **Note:** PDF export is under development.
