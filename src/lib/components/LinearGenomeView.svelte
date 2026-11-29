<script>
  import { NT_STYLES, getResidueColor, getResidueTextColor, isNucleotideSequence } from '../colors.js';
  import { rawText, sourceName, selStart, selEnd } from '../viewerState.js';

  export let sequence = '';
  export let searchQuery = ''; // debounced motif search; a match becomes the selection

  // Fixed minimum selection window = 3 residues (hi - lo >= 2)
  const MIN_GAP = 2;
  // Volume-knob rubber-band: near the limit the knob visually resists
  // (moves at a fraction of the finger) and springs back on release
  const RUBBER = 0.3;
  const MAX_OFF = 2;
  let visOffStart = 0;
  let visOffEnd = 0;

  let activeHandle = 'end'; // Stop handle active by default; Start takes over at the extreme right
  let copied = false;
  let copyTimer = null;

  // Protein alignments get AA pastel coding; DNA/RNA get nucleotide coding
  $: isNt = isNucleotideSequence(sequence);

  $: seqArr = sequence.split('');
  $: LENGTH = sequence.length;
  // Clamp selection to sequence bounds and enforce the minimum window (derived,
  // no mutation — avoids reactive cycles when the sequence changes)
  $: cStart = Math.max(1, Math.min($selStart, LENGTH));
  $: cEnd = Math.max(1, Math.min($selEnd, LENGTH));
  $: lo = Math.min(cStart, cEnd);
  $: hi0 = Math.max(cStart, cEnd);
  $: hi = hi0 - lo < MIN_GAP ? Math.min(LENGTH, lo + MIN_GAP) : hi0;
  // When both handles are pushed to the extreme right, hand priority to Start
  $: if (LENGTH > 0 && $selEnd === LENGTH && $selStart >= LENGTH - MIN_GAP) activeHandle = 'start';
  $: selectedSeq = sequence.slice(lo - 1, hi);
  $: gcCount = (selectedSeq.match(/[GC]/g) || []).length;
  $: gcPercent = selectedSeq.length ? Math.round((gcCount / selectedSeq.length) * 100) : 0;

  // Search match acts as a selection (slider-style)
  let searchMiss = false;
  $: if (searchQuery !== null) {
    const m = searchQuery.trim().toUpperCase();
    if (m) {
      const idx = sequence.toUpperCase().indexOf(m);
      if (idx !== -1) {
        $selStart = idx + 1;
        $selEnd = idx + m.length;
        searchMiss = false;
        visOffStart = 0;
        visOffEnd = 0;
      } else {
        searchMiss = true;
      }
    } else {
      searchMiss = false;
    }
  }

  function ntStyle(ch, nt) {
    const c = ch.toUpperCase();
    if (nt) return NT_STYLES[c] || { bg: '#F1F3F5', text: '#64748B' };
    return { bg: getResidueColor(c), text: getResidueTextColor(c) };
  }

  async function copySelected() {
    try {
      await navigator.clipboard.writeText(selectedSeq);
    } catch {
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
</script>

<!-- Selected region card (top card in Sequence Viewer mode) -->
<section class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs mb-6">
  <div class="flex items-center justify-between">
    <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100">Selected region</h2>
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

  <div class="mt-3 flex items-end gap-3">
    <span class="text-[38px] leading-none font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">{lo}–{hi}</span>
    <span class="pb-1 text-xs text-neutral-400 dark:text-neutral-500 font-medium">{selectedSeq.length} residues</span>
  </div>

  <!-- Selected residue tiles (max 10 rows, then scroll) -->
  <div class="mt-4 flex flex-wrap gap-2 max-h-[34.5rem] overflow-y-auto pr-1">
    {#each selectedSeq.split('') as ch}
      {@const s = ntStyle(ch, isNt)}
      <div
        class="w-11 h-12 rounded-2xl flex items-center justify-center text-lg font-bold"
        style="background-color: {s.bg}; color: {s.text};"
      >
        {ch}
      </div>
    {/each}
  </div>

  <div class="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-700">
    <div class="text-xs text-neutral-400 dark:text-neutral-500 font-medium">
      GC content <span class="ml-1 text-sm font-bold text-neutral-800 dark:text-neutral-100">{gcPercent}%</span>
    </div>
  </div>
</section>

<slot />

<!-- Sequence Viewer grid card -->
<section class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs">
  <div class="flex items-center justify-between">
    <div>
      <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100">Sequence Viewer</h2>
    </div>

    <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-700/60 rounded-full px-3 py-1.5">1–{LENGTH}</span>
    {#if searchQuery.trim() && searchMiss}
      <span class="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">Not found</span>
    {/if}
  </div>

  <!-- Selection window slider (top of card on desktop) -->
  <div class="mb-4 pb-4 border-b border-neutral-100 dark:border-neutral-700">
    <div class="flex items-center gap-2">
      <span class="text-xs font-semibold text-neutral-500 dark:text-neutral-400">Selection window</span>
      <span class="text-xs font-bold text-slate-700 dark:text-neutral-300">{lo}–{hi}</span>
    </div>

    <div class="relative mt-4 h-10">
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

  <!-- Grid: fixed-size residue tiles matching the Selected region card -->
  <div class="mt-4 flex flex-wrap gap-x-2 gap-y-3 max-h-[30rem] overflow-y-auto px-2 pr-3">
    {#each seqArr as ch, idx}
      {@const pos = idx + 1}
      {@const s = ntStyle(ch, isNt)}
      {@const inSel = pos >= lo && pos <= hi}
      <button
        on:click={() => handleCellTap(pos)}
        class="flex flex-col items-center gap-1 focus:outline-none"
      >
        <span
          class="w-11 h-12 rounded-2xl flex items-center justify-center text-lg font-bold transition-all relative {inSel ? 'cell-selected' : ''}"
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
</section>

<style>
  /* Dual-handle range slider, Material 3 style */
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
      0 0 0 10px rgba(163, 163, 163, 0.15);
  }
  .range-thumb::-webkit-slider-thumb:active {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      0 0 0 14px rgba(169, 169, 169, 0.28);
  }
  :global(.dark) .range-thumb::-webkit-slider-thumb:active {
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.6),
      0 0 0 14px rgba(163, 163, 163, 0.2);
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
      inset 0 1px 1px rgba(255, 255, 255, 0.5);
    transition: box-shadow 0.15s ease-in-out;
    cursor: pointer;
  }
  :global(.dark) .range-thumb::-moz-range-thumb {
    background: linear-gradient(160deg, #d4d4d4 0%, #a3a3a3 50%, #737373 100%);
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.6),
      inset 0 1px 1px rgba(255, 255, 255, 0.35);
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
