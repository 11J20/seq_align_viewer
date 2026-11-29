<script>
  export let onFileUpload;
  export let onPasteSubmit;
  export let samples = [];
  export let activeSampleId = '';
  export let onSelectSample;
  export let onExportPdf;
  export let onOpenLegend;
  export let isExportingPdf = false;
  export let exportStatusText = '';
  export let desktopView = 'msa'; // 'msa' | 'linear' — Display Controls are MSA-only
  export let colorMode = 'all'; // 'all' | 'matches' | 'mismatches' | 'gaps'
  export let blockSize = 50; // 40, 50, 60, 80, 100, 0 (no wrap)
  export let showCoordinates = true;
  export let showConsensus = true;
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
  <div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
        <svg class="w-4 h-4 text-[#A9A9A9]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        File Input & Source
      </h3>
      {#if currentFileName}
        <span class="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-700/60 px-2 py-0.5 rounded-md truncate max-w-[130px]" title={currentFileName}>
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
      class="border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all duration-200 {isDragging ? 'border-[#A9A9A9] bg-[#D3D3D3]/50 dark:bg-neutral-700/40' : 'border-[#C0C0C0] dark:border-neutral-600 hover:border-[#A9A9A9] hover:bg-[#F5F5F5] dark:hover:bg-neutral-700/40'}"
    >
      <input
        type="file"
        bind:this={fileInputRef}
        on:change={handleFileChange}
        accept=".txt,.aln,.water,.needle,.fa,.fasta"
        class="hidden"
      />
      <div class="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
        <div class="w-9 h-9 rounded-full bg-[#D3D3D3] dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </div>
        <p class="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
          Upload <span class="text-[#A9A9A9] dark:text-neutral-300 underline">alignment file</span>
        </p>
        <p class="text-[11px] text-neutral-400 dark:text-neutral-500">
          ClustalW (.aln), EMBOSS Water (.txt, .water)
        </p>
      </div>
    </div>

    <!-- Fallback Paste Text Area Toggle -->
    <div class="mt-3">
      <button
        type="button"
        on:click={() => (isPasteOpen = !isPasteOpen)}
        class="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 bg-neutral-50/80 dark:bg-neutral-700/40 hover:bg-neutral-100/80 dark:hover:bg-neutral-700/70 rounded-xl transition-all"
      >
        <span class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
            class="w-full text-xs font-mono p-3 rounded-xl border border-[#D3D3D3] dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#A9A9A9]/50 dark:focus:ring-neutral-500 resize-y"
          ></textarea>
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              on:click={handleLoadFromCurrent}
              class="text-[11px] text-[#A9A9A9] dark:text-neutral-300 hover:underline font-medium"
            >
              Load Current
            </button>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                on:click={() => (pastedInput = '')}
                class="px-2.5 py-1 text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700"
              >
                Clear
              </button>
              <button
                type="button"
                on:click={handlePasteParse}
                disabled={!pastedInput.trim()}
                class="px-3 py-1 text-xs font-medium bg-[#A9A9A9] hover:bg-[#8f8f8f] dark:bg-neutral-600 dark:hover:bg-neutral-500 text-white rounded-lg shadow-xs transition-all disabled:opacity-50"
              >
                Parse & Render
              </button>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>

  <!-- Load Samples Card -->
  <div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs">
    <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-3">
      <svg class="w-4 h-4 text-[#A9A9A9]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h10m-10 4h7" />
      </svg>
      Load Samples
    </h3>
    <div class="flex flex-col gap-1.5">
      {#each samples as sample}
        <button
          on:click={() => onSelectSample(sample)}
          class="px-3 py-2 rounded-xl text-xs font-medium text-left transition-all {activeSampleId ===
          sample.id
            ? 'bg-[#C0C0C0] dark:bg-neutral-600/70 text-neutral-900 dark:text-neutral-100 shadow-2xs'
            : 'bg-slate-100/70 dark:bg-neutral-700/50 text-neutral-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-700'}"
          title={sample.description}
        >
          {sample.name}
        </button>
      {/each}
    </div>
  </div>

  <!-- UI Controls & Display Toggles Card (MSA mode only) -->
  {#if desktopView === 'msa'}
  <div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs">
    <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100 flex items-center gap-2 mb-4">
      <svg class="w-4 h-4 text-[#A9A9A9]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
      </svg>
      Display Controls
    </h3>

    <div class="space-y-4 text-xs text-neutral-700 dark:text-neutral-300">
      <!-- Coloring Mode Selector -->
      <div>
        <span class="block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5 uppercase tracking-wider">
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
              class="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-center {colorMode === mode.id ? 'bg-[#D3D3D3] dark:bg-neutral-600/70 text-neutral-800 dark:text-neutral-100 border border-[#C0C0C0] dark:border-neutral-500 shadow-2xs' : 'bg-neutral-100/70 dark:bg-neutral-700/50 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700'}"
            >
              {mode.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- Block Wrap Length Selector -->
      <div class="pt-2 border-t border-neutral-100 dark:border-neutral-700">
        <span class="block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5 uppercase tracking-wider">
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
              class="px-2 py-1.5 rounded-lg text-xs font-medium transition-all text-center {blockSize === b.size ? 'bg-[#A9A9A9] dark:bg-neutral-600 text-white shadow-2xs' : 'bg-neutral-100/70 dark:bg-neutral-700/50 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700'}"
            >
              {b.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- Position Coordinates Toggle -->
      <label class="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-700 cursor-pointer">
        <span class="font-medium text-neutral-700 dark:text-neutral-300">Residue Numbers (1-N)</span>
        <input
          type="checkbox"
          bind:checked={showCoordinates}
          class="rounded text-[#A9A9A9] focus:ring-[#A9A9A9] w-4 h-4 cursor-pointer"
        />
      </label>

      <!-- Consensus Match Row Toggle -->
      <label class="flex items-center justify-between cursor-pointer">
        <span class="font-medium text-neutral-700 dark:text-neutral-300">Consensus / Match Row</span>
        <input
          type="checkbox"
          bind:checked={showConsensus}
          class="rounded text-[#A9A9A9] focus:ring-[#A9A9A9] w-4 h-4 cursor-pointer"
        />
      </label>
    </div>
  </div>
  {/if}

  <!-- Actions Card: Legend & PDF Export -->
  <div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs">
    <div class="flex flex-col gap-2">
      <button
        on:click={onOpenLegend}
        class="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-white/80 dark:bg-neutral-800 hover:bg-white dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 border border-[#C0C0C0] dark:border-neutral-700 shadow-2xs transition-all hover:shadow-xs active:scale-95"
      >
        <span class="w-3 h-3 rounded-full bg-[#A9A9A9]"></span>
        Legends
      </button>
      <button
        on:click={onExportPdf}
        disabled={isExportingPdf}
        title="PDF export is under development"
        class="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#A9A9A9] hover:bg-[#8f8f8f] dark:bg-neutral-600 dark:hover:bg-neutral-500 text-white shadow-sm transition-all hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed active:scale-95"
      >
        {#if isExportingPdf}
          <svg class="animate-spin w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          <span>{exportStatusText || 'Exporting...'}</span>
        {:else}
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>Export to PDF</span>
          <span class="text-[9px] font-semibold uppercase tracking-wider bg-white/25 rounded px-1 py-0.5">Soon</span>
        {/if}
      </button>
    </div>
  </div>
</aside>
