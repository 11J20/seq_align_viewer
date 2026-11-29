<script>
  export let onFileUpload;
  export let onPasteSubmit;
  export let colorEnabled = true;
  export let colorMode = 'all'; // 'all' | 'matches' | 'mismatches' | 'gaps'
  export let blockSize = 50; // 40, 50, 60, 80, 100, 0 (no wrap)
  export let showCoordinates = true;
  export let showConsensus = true;
  export let searchQuery = '';
  export let rawText = '';
  export let currentFileName = '';

  let isPasteOpen = false;
  let pastedInput = '';
  let isDragging = false;
  let fileInputRef;

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file) {
      currentFileName = file.name;
      onFileUpload(file);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    isDragging = false;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      currentFileName = file.name;
      onFileUpload(file);
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    isDragging = true;
  }

  function handleDragLeave() {
    isDragging = false;
  }

  function handleDropZoneKeydown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInputRef.click();
    }
  }

  function handlePasteParse() {
    if (pastedInput.trim()) {
      onPasteSubmit(pastedInput);
      isPasteOpen = false;
    }
  }

  function handleLoadFromCurrent() {
    pastedInput = rawText;
    isPasteOpen = true;
  }
</script>

<aside class="w-full flex flex-col gap-5">
  <!-- Upload & Input Card -->
  <div class="bg-white/80 rounded-2xl border border-slate-200/80 p-5 shadow-xs backdrop-blur-xs">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
        <svg class="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        File Input & Source
      </h3>
      {#if currentFileName}
        <span class="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[130px]" title={currentFileName}>
          {currentFileName}
        </span>
      {/if}
    </div>

    <!-- Drag & Drop Zone -->
    <div
      role="button"
      tabindex="0"
      aria-label="Upload alignment file via file dialog or drag and drop"
      on:dragover={handleDragOver}
      on:dragleave={handleDragLeave}
      on:drop={handleDrop}
      on:click={() => fileInputRef.click()}
      on:keydown={handleDropZoneKeydown}
      class="border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all duration-200 {isDragging ? 'border-purple-400 bg-purple-50/60' : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50/70'}"
    >
      <input
        type="file"
        bind:this={fileInputRef}
        on:change={handleFileChange}
        accept=".txt,.aln,.water,.needle,.fa,.fasta"
        class="hidden"
      />
      <div class="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
        <div class="w-9 h-9 rounded-full bg-purple-100/70 text-purple-600 flex items-center justify-center">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </div>
        <p class="text-xs font-semibold text-slate-700">
          Upload <span class="text-purple-600 underline">alignment file</span>
        </p>
        <p class="text-[11px] text-slate-400">
          ClustalW (.aln), EMBOSS Water (.txt, .water)
        </p>
      </div>
    </div>

    <!-- Fallback Paste Text Area Toggle -->
    <div class="mt-3">
      <button
        type="button"
        on:click={() => (isPasteOpen = !isPasteOpen)}
        class="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50/80 hover:bg-slate-100/80 rounded-xl transition-all"
      >
        <span class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Fallback Paste Text
        </span>
        <svg
          class="w-3.5 h-3.5 transition-transform duration-200 {isPasteOpen ? 'rotate-180' : ''}"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {#if isPasteOpen}
        <div class="mt-2.5 space-y-2">
          <textarea
            bind:value={pastedInput}
            rows="6"
            placeholder="Paste ClustalW, EMBOSS Water, or pairwise alignment text here..."
            class="w-full text-xs font-mono p-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 resize-y"
          ></textarea>
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              on:click={handleLoadFromCurrent}
              class="text-[11px] text-purple-600 hover:underline font-medium"
            >
              Load Current
            </button>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                on:click={() => (pastedInput = '')}
                class="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                Clear
              </button>
              <button
                type="button"
                on:click={handlePasteParse}
                disabled={!pastedInput.trim()}
                class="px-3 py-1 text-xs font-medium bg-purple-600 hover:bg-purple-700 text-white rounded-lg shadow-xs transition-all disabled:opacity-50"
              >
                Parse & Render
              </button>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>

  <!-- UI Controls & Display Toggles Card -->
  <div class="bg-white/80 rounded-2xl border border-slate-200/80 p-5 shadow-xs backdrop-blur-xs">
    <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2 mb-4">
      <svg class="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
      </svg>
      Display Controls
    </h3>

    <div class="space-y-4 text-xs text-slate-700">
      <!-- Toggle: Residue Coloring Switch -->
      <div class="flex items-center justify-between">
        <div>
          <span class="font-semibold text-slate-800">Pastel Color Coding</span>
          <p class="text-[11px] text-slate-400">Color 26 amino acids individually</p>
        </div>
        <button
          type="button"
          on:click={() => (colorEnabled = !colorEnabled)}
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none {colorEnabled ? 'bg-purple-600' : 'bg-slate-300'}"
          role="switch"
          aria-checked={colorEnabled}
          aria-label="Toggle individual pastel amino acid coloring"
        >
          <span
            class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out {colorEnabled ? 'translate-x-4' : 'translate-x-0'}"
          ></span>
        </button>
      </div>

      <!-- Coloring Mode Selector -->
      {#if colorEnabled}
        <div class="pt-1">
          <span class="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
            Highlight Filter
          </span>
          <div class="grid grid-cols-2 gap-1.5">
            {#each [
              { id: 'all', label: 'All Residues' },
              { id: 'matches', label: 'Matches Only' },
              { id: 'mismatches', label: 'Mismatches' },
              { id: 'gaps', label: 'Gaps Only' }
            ] as mode}
              <button
                type="button"
                on:click={() => (colorMode = mode.id)}
                class="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-center {colorMode === mode.id ? 'bg-purple-100 text-purple-900 border border-purple-200 shadow-2xs' : 'bg-slate-100/70 text-slate-600 hover:bg-slate-100'}"
              >
                {mode.label}
              </button>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Block Wrap Length Selector -->
      <div class="pt-2 border-t border-slate-100">
        <span class="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
          Residues Per Line (Block Wrapping)
        </span>
        <div class="grid grid-cols-3 gap-1.5">
          {#each [
            { size: 50, label: '50 aa' },
            { size: 60, label: '60 aa' },
            { size: 80, label: '80 aa' },
            { size: 100, label: '100 aa' },
            { size: 0, label: 'No Wrap' }
          ] as b}
            <button
              type="button"
              on:click={() => (blockSize = b.size)}
              class="px-2 py-1.5 rounded-lg text-xs font-medium transition-all text-center {blockSize === b.size ? 'bg-purple-600 text-white shadow-2xs' : 'bg-slate-100/70 text-slate-600 hover:bg-slate-100'}"
            >
              {b.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- Position Coordinates Toggle -->
      <label class="flex items-center justify-between pt-2 border-t border-slate-100 cursor-pointer">
        <span class="font-medium text-slate-700">Residue Numbers (1-N)</span>
        <input
          type="checkbox"
          bind:checked={showCoordinates}
          class="rounded text-purple-600 focus:ring-purple-400 w-4 h-4 cursor-pointer"
        />
      </label>

      <!-- Consensus Match Row Toggle -->
      <label class="flex items-center justify-between cursor-pointer">
        <span class="font-medium text-slate-700">Consensus / Match Row</span>
        <input
          type="checkbox"
          bind:checked={showConsensus}
          class="rounded text-purple-600 focus:ring-purple-400 w-4 h-4 cursor-pointer"
        />
      </label>

      <!-- Search Motif / Pattern in Alignment -->
      <div class="pt-3 border-t border-slate-100">
        <span class="block text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">
          Search Sequence Motif
        </span>
        <div class="relative">
          <input
            type="text"
            bind:value={searchQuery}
            placeholder="e.g. WGKV or HAHK..."
            aria-label="Search sequence motif"
            class="w-full text-xs font-mono uppercase px-3 py-1.5 pl-8 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300"
          />
          <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {#if searchQuery}
            <button
              type="button"
              on:click={() => (searchQuery = '')}
              aria-label="Clear search"
              class="absolute right-2 top-2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          {/if}
        </div>
      </div>
    </div>
  </div>
</aside>
