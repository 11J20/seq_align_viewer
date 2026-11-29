<script>
  import { theme, toggleTheme } from '../theme.js';
  import { parseAlignment, chunkAlignment } from '../parser.js';
  import { computeAdvancedStats } from '../stats.js';
  import { getResidueColor, getResidueTextColor, getSeqResidueColor, getSeqResidueTextColor, isNucleotideSequence, NT_STYLES } from '../colors.js';
  import StatsPanel from './StatsPanel.svelte';
  import SearchBar from './SearchBar.svelte';
  import LegendContent from './LegendContent.svelte';
  import { SAMPLES } from '../sampleData.js';
  import { rawText, sourceName, selStart, selEnd } from '../viewerState.js';

  // Starts empty — nothing is loaded until the user loads a sample or file
  let sequence = '';
  let fileInputRef;
  let pasteOpen = false;
  let samplesOpen = false;
  let pastedInput = '';
  let searchText = '';
  let linearSearchMiss = false;
  let viewMode = 'linear'; // 'linear' | 'msa'

  // Sync with the shared store: react only when new data is loaded
  let lastRaw = null;
  $: if ($rawText !== lastRaw) {
    lastRaw = $rawText;
    const parsed = $rawText ? parseAlignment($rawText) : null;
    if (parsed && parsed.isValid) {
      sequence = parsed.querySeq.replace(/-/g, '');
      viewMode = 'msa';
    } else if ($rawText) {
      const dna = extractSequence($rawText);
      if (dna) {
        sequence = dna;
        viewMode = 'linear';
      }
    }
  }

  $: LENGTH = sequence.length;
  // Precomputed once per sequence change instead of splitting on every render
  $: seqArr = sequence.split('');
  $: ntCounts = countBases(sequence);

  function countBases(seq) {
    const c = { A: 0, C: 0, G: 0, T: 0, U: 0 };
    for (let i = 0; i < seq.length; i++) {
      if (c[seq[i]] !== undefined) c[seq[i]]++;
    }
    return c;
  }

  $: ntG = ntCounts.G;
  $: ntC = ntCounts.C;

  // Soft pastel base colors, one per nucleotide
  // Monochrome black/silver tiles in dark mode; pastel coding in light mode

  let activeTab = 'browse';
  let copied = false;
  let copyTimer = null;
  let activeHandle = 'end'; // Stop handle active by default; Start takes over at the extreme right

  async function copySelected() {
    try {
      await navigator.clipboard.writeText(selectedSeq);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = selectedSeq;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copied = true;
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = false), 1800);
  }

  $: lo = Math.min($selStart, $selEnd);
  $: hi = Math.max($selStart, $selEnd);
  // When both handles are pushed to the extreme right, hand priority to Start
  $: if (LENGTH > 0 && hi === LENGTH && lo >= LENGTH - MIN_GAP) activeHandle = 'start';
  $: selectedSeq = sequence.slice(lo - 1, hi);
  $: gcCount = (selectedSeq.match(/[GC]/g) || []).length;
  $: gcPercent = selectedSeq.length ? Math.round((gcCount / selectedSeq.length) * 100) : 0;
  // Bioinformatics stats for the selected window
  $: gcSkew = gcCount > 0 ? Math.round((((ntG - ntC) / gcCount) * 100)) / 100 : null;
  $: tm = Math.round(2 * (selectedSeq.match(/[AT]/g) || []).length + 4 * gcCount);
  $: molWeight = Math.round(
    (selectedSeq.match(/A/g) || []).length * 313.21 +
      (selectedSeq.match(/T/g) || []).length * 304.2 +
      (selectedSeq.match(/C/g) || []).length * 289.18 +
      (selectedSeq.match(/G/g) || []).length * 329.21 -
      61.96
  );

  function ntStyle(ch, nt) {
    const c = ch.toUpperCase();
    if (nt) return NT_STYLES[c] || { bg: '#F1F3F5', text: '#64748B' };
    return { bg: getResidueColor(c), text: getResidueTextColor(c) };
  }

  // Fixed minimum selection window = 3 residues (hi - lo >= 2)
  const MIN_GAP = 2;
  // Volume-knob rubber-band: near the limit the knob visually resists
  // (moves at a fraction of the finger) and springs back on release
  const RUBBER = 0.3;
  const MAX_OFF = 2;
  let visOffStart = 0;
  let visOffEnd = 0;

  // Tap a cell to start a selection; tap another to extend it
  function handleCellTap(i) {
      if ($selEnd - $selStart > 0 && i !== $selStart) {
        $selStart = Math.min($selStart, i);
        $selEnd = Math.max($selEnd, i);
        if ($selEnd - $selStart < MIN_GAP) $selEnd = Math.min(LENGTH, $selStart + MIN_GAP);
      } else {
        $selStart = i;
        $selEnd = Math.min(LENGTH, i + MIN_GAP);
        $selStart = Math.max(1, $selEnd - MIN_GAP);
      }
      visOffStart = 0;
      visOffEnd = 0;
  }

  function onStartInput(e) {
    // Start handle can never pass the stop handle minus the minimum gap
    activeHandle = 'start';
    const displayed = $selStart + visOffStart;
    const delta = +e.target.value - displayed;
    const raw = $selStart + delta;
    const clamped = Math.max(1, Math.min(raw, $selEnd - MIN_GAP));
    const overshoot = raw - clamped;
    visOffStart = Math.sign(overshoot) * Math.min(Math.abs(overshoot) * RUBBER, MAX_OFF);
    $selStart = clamped;
    e.target.value = $selStart + visOffStart;
  }
  function snapStart(e) {
    visOffStart = 0;
    e.target.value = $selStart;
  }
  function onEndInput(e) {
    activeHandle = 'end';
    const displayed = $selEnd + visOffEnd;
    const delta = +e.target.value - displayed;
    const raw = $selEnd + delta;
    const clamped = Math.min(LENGTH, Math.max(raw, $selStart + MIN_GAP));
    const overshoot = raw - clamped;
    visOffEnd = Math.sign(overshoot) * Math.min(Math.abs(overshoot) * RUBBER, MAX_OFF);
    $selEnd = clamped;
    e.target.value = $selEnd + visOffEnd;
  }
  function snapEnd(e) {
    visOffEnd = 0;
    e.target.value = $selEnd;
  }

  // Extract a plain DNA sequence from raw text (FASTA-aware)
  function extractSequence(text) {
    return text
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('>'))
      .join('')
      .toUpperCase()
      .replace(/[^ACGTN]/g, '');
  }

  // Parsed alignment for the MSA card view and the Insights tab
  $: alignmentData = $rawText ? parseAlignment($rawText) : null;
  $: msaBlocks = viewMode === 'msa' && alignmentData && alignmentData.isValid ? chunkAlignment(alignmentData, 30) : [];
  $: isNtMsa = alignmentData && alignmentData.isValid && isNucleotideSequence(alignmentData.querySeq + alignmentData.targetSeq);
  // Sequence Viewer / Selected region: protein sequences get AA coding, DNA/RNA get NT coding
  $: isNtSeq = isNucleotideSequence(sequence);
  $: advancedStats = computeAdvancedStats(alignmentData);
  // Residue/base frequencies for the Legends tab (alignment if loaded, else current sequence)
  $: legendCounts = (() => {
    const map = {};
    const src = alignmentData && alignmentData.isValid
      ? alignmentData.querySeq + alignmentData.targetSeq
      : sequence;
    for (const ch of src.toUpperCase()) map[ch] = (map[ch] || 0) + 1;
    return map;
  })();

  function matchSymbolClass(m) {
    if (m === '|' || m === ':' || m === '.') return 'text-slate-600 dark:text-neutral-300';
    return 'text-transparent';
  }

  // Linear mode: a search match directly becomes the selection (slider-style)
  $: if (viewMode === 'linear' && searchText.trim()) {
    const m = searchText.trim().toUpperCase();
    const idx = sequence.toUpperCase().indexOf(m);
    if (idx !== -1) {
      $selStart = idx + 1;
      $selEnd = Math.min(LENGTH, idx + m.length);
      linearSearchMiss = false;
    } else {
      linearSearchMiss = true;
    }
  }

  // MSA mode: highlight motif matches on both sequences
  $: msaSearch = viewMode === 'msa' ? searchText.trim().toUpperCase() : '';
  $: msaHits = findMatches(msaBlocks, msaSearch);

  function findMatches(bks, motif) {
    const q = new Set();
    const t = new Set();
    if (!motif || !bks.length) return { q, t };
    const cols = [];
    bks.forEach((b) => b.columns.forEach((c) => cols.push(c)));
    const fq = cols.map((c) => c.qChar.toUpperCase()).join('');
    const ft = cols.map((c) => c.tChar.toUpperCase()).join('');
    let i = fq.indexOf(motif);
    while (i !== -1) {
      for (let k = i; k < i + motif.length; k++) q.add(cols[k]?.columnIndex);
      i = fq.indexOf(motif, i + 1);
    }
    i = ft.indexOf(motif);
    while (i !== -1) {
      for (let k = i; k < i + motif.length; k++) t.add(cols[k]?.columnIndex);
      i = ft.indexOf(motif, i + 1);
    }
    return { q, t };
  }

  // Route loaded text through the shared store (desktop + mobile stay in sync)
  function loadFromText(text, name) {
    rawText.set(text);
    sourceName.set(name);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target.result === 'string') {
        loadFromText(ev.target.result, file.name);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handlePasteLoad() {
    if (!pastedInput.trim()) return;
    loadFromText(pastedInput, 'Pasted sequence');
    pastedInput = '';
    pasteOpen = false;
  }
</script>

<div class="min-h-[100dvh] bg-[#F5F5F5] dark:bg-[#0A0A0A] text-neutral-800 dark:text-neutral-200 font-sans flex flex-col">
  <!-- Floating Liquid Glass top bar -->
  <header class="fixed top-3 inset-x-0 z-40 px-4">
    <div class="relative max-w-md mx-auto h-12 rounded-full bg-white/60 dark:bg-neutral-900/55 backdrop-blur-2xl border border-white/50 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)] overflow-hidden">
      <!-- Specular highlight -->
      <div class="absolute inset-0 bg-gradient-to-b from-white/60 via-white/10 to-transparent dark:from-white/10 dark:via-transparent pointer-events-none"></div>
      <div class="relative h-full flex items-center justify-between px-5">
        <h1 class="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100">saishōgen</h1>
        <button
          on:click={toggleTheme}
          class="w-8 h-8 rounded-full bg-white/50 dark:bg-white/10 border border-white/50 dark:border-white/10 flex items-center justify-center text-neutral-600 dark:text-neutral-300 transition-all active:scale-90"
          aria-label="Toggle dark mode"
        >
          {#if $theme === 'dark'}
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4" />
              <path stroke-linecap="round" d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" />
            </svg>
          {:else}
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          {/if}
        </button>
      </div>
    </div>
  </header>

  <!-- Scrollable content -->
  <div class="flex-1 overflow-y-auto px-4 pt-20 pb-4 w-full">

    {#if activeTab === 'insights'}
      <!-- Insights tab: content follows the sample type loaded in the viewer -->
      <h1 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">Insights</h1>
      {#if viewMode === 'msa' && alignmentData && alignmentData.isValid}
        <div class="mt-4">
          <StatsPanel metadata={alignmentData.metadata} advanced={advancedStats} />
        </div>
      {:else}
        <section class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs mb-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-neutral-100 dark:border-neutral-700 gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="inline-block w-2.5 h-2.5 rounded-full bg-[#A9A9A9]"></span>
                <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100">Sequence Information</h2>
              </div>
              <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                <span class="font-semibold text-neutral-700 dark:text-neutral-200">{$sourceName}</span>
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 font-medium">
                Type: <strong class="text-neutral-800 dark:text-neutral-100">{isNtSeq ? (ntCounts.U > 0 ? 'RNA' : 'DNA') : 'Protein'}</strong>
              </span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:gap-4">
            <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
              <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
                <span>Length</span>
              </div>
              <div class="flex items-baseline gap-1.5 my-1">
                <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">{LENGTH}</span>
                <span class="text-xs text-neutral-400 dark:text-neutral-500 font-medium">nt</span>
              </div>
              <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Total bases in the sequence</p>
            </div>
            <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
              <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
                <span>GC content</span>
              </div>
              <div class="flex items-baseline gap-1.5 my-1">
                <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">{gcPercent}%</span>
              </div>
              <div class="w-full bg-[#D3D3D3] dark:bg-neutral-600/60 rounded-full h-1.5 mt-2 overflow-hidden">
                <div class="bg-[#A9A9A9] dark:bg-neutral-300 h-1.5 rounded-full transition-all duration-500" style="width: {gcPercent}%"></div>
              </div>
              <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">G + C fraction of the sequence</p>
            </div>
            <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
              <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
                <span>GC skew</span>
              </div>
              <div class="flex items-baseline gap-1.5 my-1">
                <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">{gcSkew ?? '—'}</span>
              </div>
              <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">(G − C) / (G + C) skew measure</p>
            </div>
            <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
              <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
                <span>Melting Tm</span>
              </div>
              <div class="flex items-baseline gap-1.5 my-1">
                <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">{tm}°C</span>
              </div>
              <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Wallace-rule estimate</p>
            </div>
            <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
              <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
                <span>Mol. weight</span>
              </div>
              <div class="flex items-baseline gap-1.5 my-1">
                <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">{(molWeight / 1000).toFixed(1)}</span>
                <span class="text-xs text-neutral-400 dark:text-neutral-500 font-medium">kDa</span>
              </div>
              <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Single-strand molecular mass</p>
            </div>
          </div>

          <div class="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-700">
            <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-2 mb-3">Base composition</h3>
            <div class="grid grid-cols-5 gap-2">
              {#each ['A', 'C', 'G', 'T', 'U'] as base}
                {@const s = NT_STYLES[base]}
                <div class="rounded-xl p-2.5 flex flex-col items-center gap-1" style="background-color: {s.bg};">
                  <span class="text-base font-bold" style="color: {s.text};">{base}</span>
                  <span class="text-[10px] font-mono font-semibold" style="color: {s.text};">{ntCounts[base]}</span>
                </div>
              {/each}
            </div>
          </div>
        </section>
      {/if}
    {:else if activeTab === 'legends'}
      <!-- Legends tab: AA + nucleotide reference -->
      <h1 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">Legends</h1>
      <div class="mt-4">
        <LegendContent counts={legendCounts} />
      </div>
    {:else}
      {#if !$rawText}
        <!-- Empty launch state -->
        <section class="mt-4 bg-white dark:bg-neutral-800/70 rounded-3xl p-8 shadow-sm text-center">
          <div class="w-10 h-10 rounded-full bg-[#D3D3D3] dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center mx-auto mb-3">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </div>
          <p class="text-xs font-semibold text-neutral-600 dark:text-neutral-300">No data loaded yet</p>
          <p class="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">Use Load Samples or upload a file above to begin.</p>
        </section>
      {/if}

    <!-- File Input & Source card -->
    <section class="mt-4 bg-white dark:bg-neutral-800/70 rounded-3xl p-5 shadow-sm">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold text-slate-800 dark:text-neutral-100">File Input & Source</h2>
      </div>

      <input
        bind:this={fileInputRef}
        type="file"
        accept=".txt,.fa,.fasta,.seq,.aln,.water,.needle"
        class="hidden"
        on:change={handleFileChange}
      />
      <button
        on:click={() => fileInputRef.click()}
        class="mt-3 w-full border-2 border-dashed border-[#D3D3D3] dark:border-neutral-600 hover:border-[#A9A9A9] dark:hover:border-neutral-500 hover:bg-[#F5F5F5] dark:hover:bg-neutral-700/40 rounded-2xl p-4 flex flex-col items-center gap-1.5 transition-all"
      >
        <div class="w-9 h-9 rounded-full bg-[#D3D3D3] dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </div>
        <p class="text-xs font-semibold text-neutral-700 dark:text-neutral-200">Upload <span class="text-[#A9A9A9] dark:text-neutral-300 underline">sequence or alignment file</span></p>
        <p class="text-[11px] text-neutral-400 dark:text-neutral-500">FASTA (.fa, .txt) or ClustalW / EMBOSS (.aln, .water)</p>
      </button>

      <button
        on:click={() => (pasteOpen = !pasteOpen)}
        class="mt-2.5 w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 bg-neutral-50/80 dark:bg-neutral-700/40 hover:bg-neutral-100/80 dark:hover:bg-neutral-700/70 rounded-xl transition-all"
      >
        <span class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-neutral-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Paste Sequence Text
        </span>
        <svg class="w-3.5 h-3.5 transition-transform duration-200 {pasteOpen ? 'rotate-180' : ''}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {#if pasteOpen}
        <div class="mt-2.5 space-y-2">
          <textarea
            bind:value={pastedInput}
            rows="4"
            placeholder=">my_sequence&#10;ACGTACGT... or paste ClustalW / EMBOSS output"
            class="w-full text-xs font-mono p-3 rounded-xl border border-[#D3D3D3] dark:border-neutral-600 bg-white dark:bg-neutral-900 text-slate-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#A9A9A9]/50 dark:focus:ring-neutral-500 resize-y"
          ></textarea>
          <div class="flex justify-end gap-1.5">
            <button
              on:click={() => (pastedInput = '')}
              class="px-2.5 py-1 text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-200 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-700"
            >
              Clear
            </button>
            <button
              on:click={handlePasteLoad}
              disabled={!pastedInput.trim()}
              class="px-3 py-1 text-xs font-medium bg-[#A9A9A9] hover:bg-[#8f8f8f] dark:bg-neutral-600 dark:hover:bg-neutral-500 text-white rounded-lg shadow-xs transition-all disabled:opacity-50"
            >
              Load Sequence
            </button>
          </div>
        </div>
      {/if}

      <!-- Load Samples -->
      <button
        on:click={() => (samplesOpen = !samplesOpen)}
        class="mt-2.5 w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-neutral-100 bg-slate-50/80 dark:bg-neutral-700/40 hover:bg-slate-100/80 dark:hover:bg-neutral-700/70 rounded-xl transition-all"
      >
        <span class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-500 dark:text-neutral-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h10m-10 4h7" />
          </svg>
          Load Samples
        </span>
        <svg class="w-3.5 h-3.5 transition-transform duration-200 {samplesOpen ? 'rotate-180' : ''}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {#if samplesOpen}
        <div class="mt-2.5 space-y-1.5">
          {#each SAMPLES as sample}
            <button
              on:click={() => { loadFromText(sample.data, sample.name); samplesOpen = false; }}
              class="w-full px-3 py-2 rounded-xl text-xs font-medium text-left transition-all bg-slate-100/70 dark:bg-neutral-700/50 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-700"
              title={sample.description}
            >
              {sample.name}
            </button>
          {/each}
        </div>
      {/if}
    </section>

    {#if $rawText && viewMode === 'linear'}
    <!-- Selected region card -->
    <section class="mt-5 bg-white dark:bg-neutral-800/70 rounded-3xl p-5 shadow-sm">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold text-neutral-800 dark:text-neutral-100">Selected region</h2>
        <div class="flex items-center">
          <button
            on:click={copySelected}
            class="flex items-center gap-1 text-[11px] font-semibold rounded-full px-3 py-1 transition-all {copied ? 'text-neutral-700 dark:text-neutral-200 bg-[#D3D3D3] dark:bg-neutral-600/70' : 'text-neutral-500 dark:text-neutral-400 bg-[#F5F5F5] dark:bg-neutral-700/60 hover:bg-[#D3D3D3] hover:text-neutral-700 dark:hover:bg-neutral-700 dark:hover:text-neutral-200'}"
            aria-label="Copy selected sequence"
          >
            {#if copied}
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied
            {:else}
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <rect x="9" y="9" width="12" height="12" rx="2" />
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
              Copy
            {/if}
          </button>
        </div>
      </div>

      <div class="mt-3 flex items-end gap-3">
        <span class="text-[38px] leading-none font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">{lo}–{hi}</span>
        <span class="pb-1 text-xs text-slate-400 dark:text-neutral-500 font-medium">{selectedSeq.length} residues</span>
      </div>

      <!-- Selected nucleotide tiles (max 4 rows, then scroll) -->
      <div class="mt-4 flex flex-wrap gap-2 max-h-[13.5rem] overflow-y-auto pr-1">
        {#each selectedSeq.split('') as ch}
          {@const s = ntStyle(ch, isNtSeq)}
          <div
            class="w-11 h-12 rounded-2xl flex items-center justify-center text-lg font-bold"
            style="background-color: {s.bg}; color: {s.text};"
          >
            {ch}
          </div>
        {/each}
      </div>

      <div class="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-700">
        <div class="text-xs text-slate-400 dark:text-neutral-500 font-medium">
          GC content <span class="ml-1 text-sm font-bold text-slate-800 dark:text-neutral-100">{gcPercent}%</span>
        </div>
      </div>
    </section>
    {:else if $rawText && viewMode === 'msa' && alignmentData && alignmentData.isValid}
    <!-- Compact alignment statistics card (MSA mode) -->
    <section class="mt-5 bg-white dark:bg-neutral-800/70 rounded-3xl p-4 shadow-sm">
      <h2 class="text-sm font-bold text-slate-800 dark:text-neutral-100">Alignment Statistics & Metrics</h2>
      <div class="mt-2.5 flex flex-wrap gap-1.5">
        <span class="px-2 py-1 rounded-lg bg-[#F5F5F5] dark:bg-neutral-700/50 text-[10px] font-medium text-slate-600 dark:text-neutral-300">
          Program: <strong class="text-slate-800 dark:text-neutral-100">{alignmentData.metadata.program || 'N/A'}</strong>
        </span>
        <span class="px-2 py-1 rounded-lg bg-[#F5F5F5] dark:bg-neutral-700/50 text-[10px] font-medium text-slate-600 dark:text-neutral-300">
          Matrix: <strong class="text-slate-800 dark:text-neutral-100">{alignmentData.metadata.matrix || 'N/A'}</strong>
        </span>
      </div>
      <div class="mt-3 grid grid-cols-4 gap-2">
        <div class="rounded-xl bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600 p-2 text-center">
          <p class="text-[9px] uppercase tracking-wider text-slate-400 dark:text-neutral-400 font-semibold">Identity</p>
          <p class="text-sm font-bold text-slate-800 dark:text-neutral-100 font-mono mt-0.5">{alignmentData.metadata.identityPct ?? 0}%</p>
        </div>
        <div class="rounded-xl bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600 p-2 text-center">
          <p class="text-[9px] uppercase tracking-wider text-slate-400 dark:text-neutral-400 font-semibold">Similarity</p>
          <p class="text-sm font-bold text-slate-800 dark:text-neutral-100 font-mono mt-0.5">{alignmentData.metadata.similarityPct ?? 0}%</p>
        </div>
        <div class="rounded-xl bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600 p-2 text-center">
          <p class="text-[10px] uppercase tracking-wider text-slate-400 dark:text-neutral-400 font-semibold">Gaps</p>
          <p class="text-sm font-bold text-slate-800 dark:text-neutral-100 font-mono mt-0.5">{alignmentData.metadata.gapsPct ?? 0}%</p>
        </div>
        <div class="rounded-xl bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600 p-2 text-center">
          <p class="text-[9px] uppercase tracking-wider text-slate-400 dark:text-neutral-400 font-semibold">Alignment Score</p>
          <p class="text-sm font-bold text-slate-800 dark:text-neutral-100 font-mono mt-0.5">{alignmentData.metadata.score !== 'N/A' ? alignmentData.metadata.score : '—'}</p>
        </div>
      </div>
    </section>
    {/if}

    {#if $rawText}
    <!-- Search bar -->
    <div class="mt-4 mb-4">
      <SearchBar bind:value={searchText} />
    </div>

    <!-- Sequence view card: Sequence Viewer (single FASTA) or MSA mode -->
    <section class="mt-4 bg-white dark:bg-neutral-800/70 rounded-3xl p-5 shadow-sm">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold text-neutral-800 dark:text-neutral-100">
            {viewMode === 'linear' ? 'Sequence Viewer' : 'Multiple Sequence Alignment (MSA)'}
          </h2>
          <p class="text-[11px] text-neutral-400 dark:text-neutral-500 font-medium mt-0.5">
            {#if viewMode === 'msa'}30 cols per block{/if}
          </p>
        </div>
        {#if viewMode === 'linear'}
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-700/60 rounded-full px-3 py-1.5">1–{LENGTH}</span>
            {#if searchText.trim() && linearSearchMiss}
              <span class="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">Not found</span>
            {/if}
          </div>
        {/if}
      </div>

      <!-- View toggle -->
      <div class="mt-3 grid grid-cols-2 gap-1 p-1 bg-neutral-100 dark:bg-neutral-700/50 rounded-xl">
        <button
          on:click={() => (viewMode = 'linear')}
          class="py-1.5 text-xs font-semibold rounded-lg transition-all {viewMode === 'linear' ? 'bg-[#C0C0C0] dark:bg-neutral-400 text-neutral-900 shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}"
        >
          Sequence Viewer
        </button>
        <button
          on:click={() => (viewMode = 'msa')}
          class="py-1.5 text-xs font-semibold rounded-lg transition-all {viewMode === 'msa' ? 'bg-[#C0C0C0] dark:bg-neutral-400 text-neutral-900 shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}"
        >
          MSA
        </button>
      </div>

      {#if viewMode === 'linear'}
        <!-- Grid: exactly 6 residue boxes per row, centered -->
        <div class="mt-4 grid grid-cols-6 gap-x-2 gap-y-4 max-h-80 overflow-y-auto px-2 pr-3 justify-items-center">
          {#each seqArr as ch, idx}
            {@const pos = idx + 1}
            {@const s = ntStyle(ch, isNtSeq)}
            {@const inSel = pos >= lo && pos <= hi}
            <button
              on:click={() => handleCellTap(pos)}
              class="flex flex-col items-center gap-1 focus:outline-none"
            >
              <span
                class="w-14 h-16 rounded-2xl flex items-center justify-center text-xl font-bold transition-all relative {inSel ? 'cell-selected' : ''}"
                style="background-color: {s.bg}; color: {s.text};"
              >
                {ch}
                {#if inSel}
                  <i class="sel-underline"></i>
                {/if}
              </span>
              <span class="text-[10px] font-bold text-neutral-500 dark:text-neutral-400">{String(pos).padStart(2, '0')}</span>
            </button>
          {/each}
        </div>

        <p class="mt-5 text-center text-[11px] text-neutral-400 dark:text-neutral-500 font-medium">
          <span class="inline-block align-middle mr-1">↕</span> Swipe up or down to browse
        </p>

        <!-- Selection window slider -->
        <div class="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-700">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Selection window</span>
            <span class="text-xs font-bold text-neutral-700 dark:text-neutral-300">{lo}–{hi}</span>
          </div>

          <div class="relative mt-4 h-10">
            <!-- Track -->
            <div class="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1 rounded-full bg-neutral-200 dark:bg-neutral-700"></div>
            <div
              class="absolute top-1/2 -translate-y-1/2 h-1 rounded-full bg-[#A9A9A9] dark:bg-neutral-400"
              style="left: {((lo - 1) / (LENGTH - 1)) * 100}%; right: {100 - ((hi - 1) / (LENGTH - 1)) * 100}%;"
            ></div>
            <input
              type="range" min="1" max={LENGTH} value={$selStart + visOffStart}
              on:input={onStartInput}
              on:change={snapStart}
              class="range-thumb absolute inset-x-0 top-0 h-5 w-full appearance-none bg-transparent pointer-events-none"
              style:z-index={activeHandle === 'start' ? 5 : 3}
              aria-label="Selection start"
            />
            <input
              type="range" min="1" max={LENGTH} value={$selEnd + visOffEnd}
              on:input={onEndInput}
              on:change={snapEnd}
              class="range-thumb absolute inset-x-0 bottom-0 h-5 w-full appearance-none bg-transparent pointer-events-none"
              style:z-index={activeHandle === 'end' ? 5 : 3}
              aria-label="Selection end"
            />
          </div>

          <div class="mt-1 flex items-center justify-between text-[10px] font-semibold text-neutral-400 dark:text-neutral-500">
            <span>01</span>
            <span class="font-medium text-neutral-400 dark:text-neutral-500">Drag handles to explore a region</span>
            <span>{LENGTH}</span>
          </div>
        </div>
      {:else}
        <!-- MSA mode: pairwise alignment view -->
        {#if !$rawText}
          <div class="mt-4 py-10 text-center">
            <p class="text-xs font-semibold text-neutral-600 dark:text-neutral-300">No alignment loaded</p>
            <p class="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">Upload a ClustalW (.aln) or EMBOSS (.water) file above.</p>
          </div>
        {:else if !alignmentData.isValid}
          <div class="mt-4 py-10 text-center">
            <p class="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Could not parse as an alignment</p>
            <p class="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">{alignmentData.error}</p>
          </div>
        {:else}
          <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span class="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 font-medium">
              {alignmentData.metadata.program || 'Alignment'}
            </span>
            <span class="font-semibold text-neutral-700 dark:text-neutral-200 truncate max-w-[180px]" title={alignmentData.metadata.queryName}>
              {alignmentData.metadata.queryName || 'Query'}
            </span>
            <span class="text-neutral-400">vs</span>
            <span class="font-semibold text-neutral-700 dark:text-neutral-200 truncate max-w-[180px]" title={alignmentData.metadata.targetName}>
              {alignmentData.metadata.targetName || 'Target'}
            </span>
          </div>

          <!-- Consensus symbols legend -->
          <div class="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] text-neutral-500 dark:text-neutral-400 font-mono">
            <span class="font-sans font-semibold mr-0.5">Consensus symbols:</span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F5F5] dark:bg-neutral-700/60 border border-[#C0C0C0] dark:border-neutral-600 text-neutral-600 dark:text-neutral-300">
              <span class="font-bold">|</span> Identity
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F5F5] dark:bg-neutral-700/60 border border-[#C0C0C0] dark:border-neutral-600 text-neutral-600 dark:text-neutral-300">
              <span class="font-bold">:</span> Strongly conserved
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F5F5] dark:bg-neutral-700/60 border border-[#C0C0C0] dark:border-neutral-600 text-neutral-600 dark:text-neutral-300">
              <span class="font-bold">.</span> Weakly conserved
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F5F5] dark:bg-neutral-700/60 border border-[#C0C0C0] dark:border-neutral-600 text-neutral-600 dark:text-neutral-300">
              <span class="font-bold">-</span> Gap
            </span>
          </div>

          <div class="mt-3 space-y-4">
            {#each msaBlocks as block (block.blockIndex)}
              <div class="rounded-2xl bg-[#F5F5F5] dark:bg-neutral-700/40 border border-[#D3D3D3] dark:border-neutral-600 p-3">
                <div class="flex items-center justify-between text-[10px] text-neutral-400 dark:text-neutral-500 mb-2">
                  <span class="font-semibold text-neutral-600 dark:text-neutral-300">Block {block.blockIndex}</span>
                  <span class="font-mono">{block.startColumn + 1}–{block.endColumn}</span>
                </div>
                <div class="block-scroll overflow-x-auto pb-2">
                  <div class="inline-block align-middle">
                    <!-- Query row -->
                    <div class="flex items-center gap-2 mb-1">
                      <div class="w-16 shrink-0 text-right pr-1 truncate text-[10px] font-semibold text-neutral-600 dark:text-neutral-300" title={alignmentData.metadata.queryName}>
                        {alignmentData.metadata.queryName || 'Query'}
                      </div>
                      <div class="w-8 shrink-0 text-right text-[9px] text-neutral-400 font-mono">{block.qStart ?? ''}</div>
                      <div class="flex items-center gap-[2px]">
                        {#each block.columns as col (col.columnIndex + '-q')}
                          <span
                            class="inline-flex items-center justify-center w-5 h-6 rounded text-[10px] font-bold select-none {msaHits.q.has(col.columnIndex) ? 'ring-2 ring-[#A9A9A9] dark:ring-neutral-400 z-10' : ''}"
                            style="background-color: {getSeqResidueColor(col.qChar, isNtMsa)}; color: {getSeqResidueTextColor(col.qChar, isNtMsa)};"
                          >
                            {col.qChar}
                          </span>
                        {/each}
                      </div>
                      <div class="w-8 shrink-0 text-left text-[9px] text-neutral-400 font-mono pl-1">{block.qEnd ?? ''}</div>
                    </div>
                    <!-- Match row -->
                    <div class="flex items-center gap-2 mb-1">
                      <div class="w-16 shrink-0"></div>
                      <div class="w-8 shrink-0"></div>
                      <div class="flex items-center gap-[2px]">
                        {#each block.columns as col (col.columnIndex + '-m')}
                          <span class="inline-flex items-center justify-center w-5 h-4 text-[10px] font-bold select-none {matchSymbolClass(col.mChar)}">
                            {col.mChar || ' '}
                          </span>
                        {/each}
                      </div>
                      <div class="w-8 shrink-0"></div>
                    </div>
                    <!-- Target row -->
                    <div class="flex items-center gap-2">
                      <div class="w-16 shrink-0 text-right pr-1 truncate text-[10px] font-semibold text-neutral-600 dark:text-neutral-300" title={alignmentData.metadata.targetName}>
                        {alignmentData.metadata.targetName || 'Target'}
                      </div>
                      <div class="w-8 shrink-0 text-right text-[9px] text-neutral-400 font-mono">{block.tStart ?? ''}</div>
                      <div class="flex items-center gap-[2px]">
                        {#each block.columns as col (col.columnIndex + '-t')}
                          <span
                            class="inline-flex items-center justify-center w-5 h-6 rounded text-[10px] font-bold select-none {msaHits.t.has(col.columnIndex) ? 'ring-2 ring-[#A9A9A9] dark:ring-neutral-400 z-10' : ''}"
                            style="background-color: {getSeqResidueColor(col.tChar, isNtMsa)}; color: {getSeqResidueTextColor(col.tChar, isNtMsa)};"
                          >
                            {col.tChar}
                          </span>
                        {/each}
                      </div>
                      <div class="w-8 shrink-0 text-left text-[9px] text-neutral-400 font-mono pl-1">{block.tEnd ?? ''}</div>
                    </div>
                  </div>
                </div>
              </div>
            {/each}
          </div>

          <p class="mt-4 text-center text-[11px] text-neutral-400 dark:text-neutral-500 font-medium">
            <span class="inline-block align-middle mr-1">↔</span> Swipe left or right within a block
          </p>
        {/if}
      {/if}
    </section>
    {/if}
    {/if}

    <!-- Spacer: keeps content clear of the floating bottom bar -->
    <div class="h-24" aria-hidden="true"></div>
  </div>

  <!-- Floating Liquid Glass bottom tab bar -->
  <nav class="fixed bottom-3 inset-x-0 z-40 px-4">
    <div class="relative max-w-md mx-auto h-16 rounded-full bg-white/60 dark:bg-neutral-900/55 backdrop-blur-2xl border border-white/50 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.14)] overflow-hidden">
      <!-- Specular highlight -->
      <div class="absolute inset-0 bg-gradient-to-b from-white/60 via-white/10 to-transparent dark:from-white/10 dark:via-transparent pointer-events-none"></div>
      <div class="relative h-full grid grid-cols-3 px-3 items-center">
        <button
          on:click={() => (activeTab = 'browse')}
          class="flex flex-col items-center justify-center gap-0.5 h-12 rounded-full transition-all {activeTab === 'browse' ? 'bg-white/70 dark:bg-white/10 shadow-sm text-neutral-900 dark:text-neutral-100' : 'text-neutral-500 dark:text-neutral-400'}"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path stroke-linecap="round" d="M3 9h18M8 4v5" />
          </svg>
          <span class="text-[10px] font-semibold">Browse</span>
        </button>

        <button
          on:click={() => (activeTab = 'legends')}
          class="flex flex-col items-center justify-center gap-0.5 h-12 rounded-full transition-all {activeTab === 'legends' ? 'bg-white/70 dark:bg-white/10 shadow-sm text-neutral-900 dark:text-neutral-100' : 'text-neutral-500 dark:text-neutral-400'}"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path stroke-linecap="round" d="M12 3v18" />
            <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
          </svg>
          <span class="text-[10px] font-semibold">Legends</span>
        </button>

        <button
          on:click={() => (activeTab = 'insights')}
          class="flex flex-col items-center justify-center gap-0.5 h-12 rounded-full transition-all {activeTab === 'insights' ? 'bg-white/70 dark:bg-white/10 shadow-sm text-neutral-900 dark:text-neutral-100' : 'text-neutral-500 dark:text-neutral-400'}"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" d="M5 20v-6M12 20V8M19 20v-10" />
          </svg>
          <span class="text-[10px] font-semibold">Insights</span>
        </button>
      </div>
    </div>
  </nav>
</div>

<style>
  /* Dual-handle range slider, Material 3 style:
     thin track, solid circular handles with a state-layer halo */
  .range-thumb {
    -webkit-appearance: none;
    appearance: none;
    height: 100%;
    margin: 0;
  }
  .range-thumb::-webkit-slider-thumb {
    -webkit-appearance: none;
    pointer-events: auto;
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    border: none;
    background: linear-gradient(160deg, #c0c0c0 0%, #a9a9a9 55%, #8f8f8f 100%);
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 0 rgba(169, 169, 169, 0.2),
      inset 0 1px 1px rgba(255, 255, 255, 0.5);
    transition: box-shadow 0.15s ease-in-out;
    cursor: pointer;
  }
  :global(.dark) .range-thumb::-webkit-slider-thumb {
    background: linear-gradient(160deg, #d4d4d4 0%, #a3a3a3 50%, #737373 100%);
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.6),
      0 0 0 0 rgba(148, 163, 184, 0.15),
      inset 0 1px 1px rgba(255, 255, 255, 0.35);
  }
  .range-thumb::-webkit-slider-thumb:hover {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 10px rgba(169, 169, 169, 0.2);
  }
  :global(.dark) .range-thumb::-webkit-slider-thumb:hover {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.6),
      0 0 0 10px rgba(148, 163, 184, 0.15);
  }
  .range-thumb::-webkit-slider-thumb:active {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 14px rgba(169, 169, 169, 0.28);
  }
  :global(.dark) .range-thumb::-webkit-slider-thumb:active {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.6),
      0 0 0 14px rgba(148, 163, 184, 0.2);
  }
  .range-thumb::-moz-range-thumb {
    pointer-events: auto;
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    border: none;
    background: linear-gradient(160deg, #c0c0c0 0%, #a9a9a9 55%, #8f8f8f 100%);
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 0 rgba(169, 169, 169, 0.2),
      inset 0 1px 1px rgba(255, 255, 255, 0.5);
    transition: box-shadow 0.15s ease-in-out;
    cursor: pointer;
  }
  :global(.dark) .range-thumb::-moz-range-thumb {
    background: linear-gradient(160deg, #d4d4d4 0%, #a3a3a3 50%, #737373 100%);
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.6),
      0 0 0 0 rgba(148, 163, 184, 0.15),
      inset 0 1px 1px rgba(255, 255, 255, 0.35);
  }
  .range-thumb::-moz-range-thumb:hover {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 10px rgba(169, 169, 169, 0.2);
  }
  .range-thumb::-moz-range-thumb:active {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 14px rgba(169, 169, 169, 0.28);
  }
  .range-thumb::-moz-range-track {
    background: transparent;
  }

  /* Selected cells: fancy continuous white underline beneath the range */
  .cell-selected {
    position: relative;
  }
  .sel-underline {
    position: absolute;
    bottom: -2px;
    left: 0;
    right: 0;
    height: 3px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.35);
    pointer-events: none;
  }
  :global(.dark) .sel-underline {
    background: rgba(255, 255, 255, 0.55);
  }
</style>
