<script>
  // Demo DNA segment (35 nt) shown in the mobile "sequence calendar"
  const SEQUENCE = 'ACGTAGCTTGACTATGGCATCGATTGACGCTAGC';
  const LENGTH = SEQUENCE.length;

  // Soft pastel base colors, one per nucleotide
  const NT_STYLES = {
    A: { bg: '#DDF0DC', text: '#2F6B3C' }, // soft green
    T: { bg: '#FBE3C8', text: '#9A5B1E' }, // soft peach
    G: { bg: '#DCE4F8', text: '#3D4F8F' }, // soft periwinkle blue
    C: { bg: '#EFDCF0', text: '#7A3E83' }, // soft orchid pink
  };

  let selStart = 15;
  let selEnd = 21;
  let activeTab = 'browse';

  $: lo = Math.min(selStart, selEnd);
  $: hi = Math.max(selStart, selEnd);
  $: selectedSeq = SEQUENCE.slice(lo - 1, hi);
  $: gcCount = (selectedSeq.match(/[GC]/g) || []).length;
  $: gcPercent = selectedSeq.length ? Math.round((gcCount / selectedSeq.length) * 100) : 0;

  function ntStyle(ch) {
    return NT_STYLES[ch] || { bg: '#F1F3F5', text: '#64748B' };
  }

  // Tap a cell to start a selection; tap another to extend it
  function handleCellTap(i) {
    if (selStart === selEnd && i !== selStart) {
      selEnd = i;
    } else {
      selStart = i;
      selEnd = i;
    }
  }

  function onStartInput(e) {
    selStart = Math.min(+e.target.value, selEnd);
  }
  function onEndInput(e) {
    selEnd = Math.max(+e.target.value, selStart);
  }
</script>

<div class="min-h-screen bg-[#F4F4F6] text-slate-800 font-sans flex flex-col">
  <!-- Scrollable content -->
  <div class="flex-1 overflow-y-auto px-5 pt-6 pb-28 max-w-md w-full mx-auto">

    <!-- Breadcrumb -->
    <p class="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
      Workspace / Demo Sequence
    </p>

    <!-- Title -->
    <h1 class="mt-1 text-[34px] leading-tight font-bold text-slate-900 tracking-tight">
      saishōgen
    </h1>

    <!-- Meta pill -->
    <div class="mt-3 inline-flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-sm">
      <span class="w-2 h-2 rounded-full bg-blue-500"></span>
      <span class="text-xs font-semibold text-slate-700">DNA segment</span>
      <span class="text-xs text-slate-400">•</span>
      <span class="text-xs font-medium text-slate-500">{LENGTH} nt</span>
    </div>

    <!-- Selected region card -->
    <section class="mt-5 bg-white rounded-3xl p-5 shadow-sm">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold text-slate-800">Selected region</h2>
        <span class="text-[11px] font-semibold text-blue-600 bg-blue-50 rounded-full px-3 py-1">+ strand</span>
      </div>

      <div class="mt-3 flex items-end gap-3">
        <span class="text-[38px] leading-none font-bold text-slate-900 tracking-tight">{lo}–{hi}</span>
        <span class="pb-1 text-xs text-slate-400 font-medium">{selectedSeq.length} nucleotides</span>
      </div>

      <!-- Selected nucleotide tiles -->
      <div class="mt-4 flex flex-wrap gap-2">
        {#each selectedSeq.split('') as ch}
          {@const s = ntStyle(ch)}
          <div
            class="w-11 h-12 rounded-2xl flex items-center justify-center text-lg font-bold"
            style="background-color: {s.bg}; color: {s.text};"
          >
            {ch}
          </div>
        {/each}
      </div>

      <div class="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
        <div class="text-xs text-slate-400 font-medium">
          GC content <span class="ml-1 text-sm font-bold text-slate-800">{gcPercent}%</span>
        </div>
        <div class="text-xs text-slate-400 font-medium">
          Reading direction <span class="ml-1 text-sm font-bold text-slate-800">5′ → 3′</span>
        </div>
      </div>
    </section>

    <!-- Sequence calendar card -->
    <section class="mt-4 bg-white rounded-3xl p-5 shadow-sm">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold text-slate-800">Sequence calendar</h2>
          <p class="text-[11px] text-slate-400 font-medium mt-0.5">1 cell = 1 nucleotide</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1.5">1–{LENGTH}</span>
          <button class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500" aria-label="Search sequence">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <path stroke-linecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Grid: 6 columns -->
      <div class="mt-4 grid grid-cols-6 gap-x-2 gap-y-3">
        {#each SEQUENCE.split('') as ch, idx}
          {@const pos = idx + 1}
          {@const s = ntStyle(ch)}
          {@const inSel = pos >= lo && pos <= hi}
          <button
            on:click={() => handleCellTap(pos)}
            class="flex flex-col items-center gap-1 focus:outline-none"
          >
            <span class="text-[9px] font-semibold text-slate-400">{String(pos).padStart(2, '0')}</span>
            <span
              class="w-full aspect-square rounded-xl flex items-center justify-center text-sm font-bold transition-all"
              style="background-color: {s.bg}; color: {s.text}; {inSel ? 'box-shadow: 0 0 0 2px #3B82F6; border-radius: 0.75rem;' : ''}"
            >
              {ch}
            </span>
          </button>
        {/each}
      </div>

      <p class="mt-5 text-center text-[11px] text-slate-400 font-medium">
        <span class="inline-block align-middle mr-1">↕</span> Swipe up or down to browse
      </p>

      <!-- Selection window slider -->
      <div class="mt-4 pt-4 border-t border-slate-100">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">Selection window</span>
          <span class="text-xs font-bold text-blue-600">{lo}–{hi}</span>
        </div>

        <div class="relative mt-3 h-6">
          <!-- Track -->
          <div class="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1.5 rounded-full bg-slate-200"></div>
          <div
            class="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-blue-500"
            style="left: {((lo - 1) / (LENGTH - 1)) * 100}%; right: {100 - ((hi - 1) / (LENGTH - 1)) * 100}%;"
          ></div>
          <input
            type="range" min="1" max={LENGTH} value={selStart}
            on:input={onStartInput}
            class="range-thumb absolute inset-0 w-full appearance-none bg-transparent pointer-events-none"
            aria-label="Selection start"
          />
          <input
            type="range" min="1" max={LENGTH} value={selEnd}
            on:input={onEndInput}
            class="range-thumb absolute inset-0 w-full appearance-none bg-transparent pointer-events-none"
            aria-label="Selection end"
          />
        </div>

        <div class="mt-1 flex items-center justify-between text-[10px] font-semibold text-slate-400">
          <span>01</span>
          <span class="font-medium text-slate-400">Drag handles to explore a region</span>
          <span>{LENGTH}</span>
        </div>
      </div>
    </section>
  </div>

  <!-- Bottom tab bar -->
  <nav class="fixed bottom-0 inset-x-0 bg-white/90 backdrop-blur-md border-t border-slate-100">
    <div class="max-w-md mx-auto grid grid-cols-3 px-6 pt-2 pb-5">
      <button
        on:click={() => (activeTab = 'browse')}
        class="flex flex-col items-center gap-1 py-1 rounded-2xl {activeTab === 'browse' ? 'text-blue-600' : 'text-slate-400'}"
      >
        <span class="px-4 py-1 rounded-full {activeTab === 'browse' ? 'bg-blue-50' : ''}">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path stroke-linecap="round" d="M3 9h18M8 4v5" />
          </svg>
        </span>
        <span class="text-[11px] font-semibold">Browse</span>
      </button>

      <button
        on:click={() => (activeTab = 'saved')}
        class="flex flex-col items-center gap-1 py-1 rounded-2xl {activeTab === 'saved' ? 'text-blue-600' : 'text-slate-400'}"
      >
        <span class="px-4 py-1 rounded-full {activeTab === 'saved' ? 'bg-blue-50' : ''}">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 4h12v16l-6-4-6 4V4z" />
          </svg>
        </span>
        <span class="text-[11px] font-semibold">Saved</span>
      </button>

      <button
        on:click={() => (activeTab = 'insights')}
        class="flex flex-col items-center gap-1 py-1 rounded-2xl {activeTab === 'insights' ? 'text-blue-600' : 'text-slate-400'}"
      >
        <span class="px-4 py-1 rounded-full {activeTab === 'insights' ? 'bg-blue-50' : ''}">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" d="M5 20v-6M12 20V8M19 20v-10" />
          </svg>
        </span>
        <span class="text-[11px] font-semibold">Insights</span>
      </button>
    </div>
  </nav>
</div>

<style>
  /* Dual-handle range slider thumbs */
  .range-thumb {
    -webkit-appearance: none;
    appearance: none;
    height: 1.5rem;
    margin: 0;
  }
  .range-thumb::-webkit-slider-thumb {
    -webkit-appearance: none;
    pointer-events: auto;
    width: 22px;
    height: 22px;
    border-radius: 9999px;
    background: #ffffff;
    border: 2.5px solid #3b82f6;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
    cursor: pointer;
  }
  .range-thumb::-moz-range-thumb {
    pointer-events: auto;
    width: 18px;
    height: 18px;
    border-radius: 9999px;
    background: #ffffff;
    border: 2.5px solid #3b82f6;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
    cursor: pointer;
  }
  .range-thumb::-moz-range-track {
    background: transparent;
  }
</style>
