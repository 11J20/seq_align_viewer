<script>
  export let onSelectSample;
  export let onExportPdf;
  export let onOpenLegend;
  export let isExportingPdf = false;
  export let exportStatusText = "";
  export let samples = [];
  export let activeSampleId = "";
</script>

<header
  class="bg-gradient-to-r from-rose-100/80 via-purple-100/70 to-sky-100/80 border-b border-purple-200/50 shadow-sm backdrop-blur-md sticky top-0 z-30"
>
  <div
    class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
  >
    <!-- Brand / Title -->
    <div class="flex items-center gap-3">
      <div
        class="w-10 h-10 rounded-2xl bg-white/90 shadow-sm border border-purple-200/60 flex items-center justify-center text-purple-600 font-mono font-bold text-lg select-none"
      >
        <svg
          class="w-6 h-6 text-purple-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 6h16M4 12h16m-7 6h7"
          />
        </svg>
      </div>
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-xl font-bold tracking-tight text-slate-800">
            PairWise
          </h1>
          <span
            class="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-purple-200/70 text-purple-800"
          >
            Alignment Viewer
          </span>
        </div>
        <p class="text-xs text-slate-500 font-normal">
          Sequence alignment viewer • EMBOSS, ClustalW & FASTA
        </p>
      </div>
    </div>

    <!-- Quick Samples & Actions -->
    <div class="flex flex-wrap items-center gap-2 sm:gap-3">
      <!-- Quick Sample Buttons -->
      <div
        class="hidden lg:flex items-center gap-1.5 bg-white/70 px-2 py-1 rounded-xl border border-purple-200/50 text-xs text-slate-600 shadow-2xs"
      >
        <span class="text-[11px] font-medium text-slate-400 pl-1">Samples:</span
        >
        {#each samples as sample}
          <button
            on:click={() => onSelectSample(sample)}
            class="px-2.5 py-1 rounded-lg text-xs font-medium transition-all {activeSampleId ===
            sample.id
              ? 'bg-purple-200/80 text-purple-900 shadow-xs'
              : 'text-slate-600 hover:bg-purple-100/60'}"
            title={sample.description}
          >
            {sample.name}
          </button>
        {/each}
      </div>

      <!-- Amino Acid Legend Modal Trigger -->
      <button
        on:click={onOpenLegend}
        class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/80 hover:bg-white text-slate-700 border border-purple-200/60 shadow-2xs transition-all hover:shadow-xs active:scale-95"
      >
        <span
          class="w-3 h-3 rounded-full bg-gradient-to-br from-pink-300 via-purple-300 to-sky-300"
        ></span>
        AA Legend (26)
      </button>

      <!-- Export to PDF Button -->
      <button
        on:click={onExportPdf}
        disabled={isExportingPdf}
        class="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white shadow-sm transition-all hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed active:scale-95"
      >
        {#if isExportingPdf}
          <svg
            class="animate-spin w-3.5 h-3.5 text-white"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            ></circle>
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            ></path>
          </svg>
          <span>{exportStatusText || "Exporting..."}</span>
        {:else}
          <svg
            class="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span>Export to PDF</span>
        {/if}
      </button>
    </div>
  </div>
</header>
