# saishōgen

saishōgen is a handy browser based tool for interactive bioinformatics sequence viewing and alignment result viewing. Load a sequence or a pairwise alignment and explore it as colorful residue tiles with search, selection and live statistics. Everything runs client side, so your data never leaves the browser.

## Try it online

A hosted version is available at [sav-navy.vercel.app](https://sav-navy.vercel.app). No setup required.

## Getting started

```bash
npm install
npm run dev
```

Open the URL shown in the terminal, for example http://localhost:5173.

Tip: start with the pre loaded samples. Use Load Samples in the sidebar on desktop, or inside the File Input and Source card on mobile, and try the app instantly without any file of your own.

## How to use it

1. Load data. Upload a FASTA sequence, a ClustalW alignment or an EMBOSS water result, or simply pick one of the pre loaded samples.
2. Sequence Viewer. Browse a single sequence as pastel colored residue tiles. Tap tiles or drag the selection slider to pick a region, then copy it from the Selected region card.
3. Alignment (MSA). Inspect pairwise alignments block by block with consensus notation: | for identical residues, : for strongly conserved and . for weakly conserved substitutions.
4. Search. Type a motif and matches highlight instantly. In the Sequence Viewer a match becomes the selection directly.
5. Insights. See statistics for whatever is loaded, from identity and similarity to GC content, melting temperature and molecular weight.
6. Legends. A full color reference for every amino acid and nucleotide from A to U.

## Features

saishōgen ships with a dark and light theme toggle that is saved between visits, a dedicated mobile layout with liquid glass bars, and a fully client side design. PDF export is under development.

## Tech stack

Built with Svelte, Vite and Tailwind CSS. Works in modern desktop and mobile browsers.

Keywords: sequence alignment viewer, MSA viewer, FASTA viewer, ClustalW, EMBOSS water, pairwise alignment, bioinformatics tools, DNA sequence viewer, browser based bioinformatics.
