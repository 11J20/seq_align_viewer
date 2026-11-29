<script>
  import LegendContent from './LegendContent.svelte';

  export let isOpen = false;
  export let onClose;
  export let alignmentData = null;

  // Calculate residue frequencies in current alignment if available
  $: counts = calculateFrequencies(alignmentData);

  function calculateFrequencies(data) {
    const map = {};
    if (!data || !data.querySeq || !data.targetSeq) return map;
    const combined = data.querySeq + data.targetSeq;
    for (let i = 0; i < combined.length; i++) {
      const c = combined[i].toUpperCase();
      map[c] = (map[c] || 0) + 1;
    }
    return map;
  }

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      onClose();
    }
  }
</script>

{#if isOpen}
  <!-- Backdrop -->
  <div
    class="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    on:click={handleBackdropClick}
    on:keydown={handleKeydown}
    role="dialog"
    aria-modal="true"
    aria-labelledby="legend-modal-title"
    tabindex="-1"
  >
    <!-- Modal Dialog -->
    <div
      class="bg-white dark:bg-neutral-900 rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-neutral-100 dark:border-neutral-700 max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in-95 duration-150"
    >
      <!-- Close Button -->
      <button
        type="button"
        on:click={onClose}
        class="absolute right-5 top-5 w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 flex items-center justify-center text-sm transition-all"
        aria-label="Close amino acid legend modal"
      >
        ✕
      </button>

      <!-- Modal Header -->
      <div class="mb-6">
        <div class="flex items-center gap-2 mb-1">
          <span class="w-3 h-3 rounded-full bg-[#A9A9A9]"></span>
          <h2 id="legend-modal-title" class="text-lg font-bold text-neutral-800 dark:text-neutral-100">
            Amino Acid & Nucleotide Reference
          </h2>
        </div>
      </div>

      <LegendContent counts={counts} />

      <!-- Modal Footer -->
      <div class="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-700 flex justify-end">
        <button
          type="button"
          on:click={onClose}
          class="px-5 py-2 text-xs font-semibold rounded-xl bg-[#A9A9A9] hover:bg-[#8f8f8f] dark:bg-neutral-600 dark:hover:bg-neutral-500 text-white shadow-xs transition-all"
        >
          Close Legend
        </button>
      </div>
    </div>
  </div>
{/if}
