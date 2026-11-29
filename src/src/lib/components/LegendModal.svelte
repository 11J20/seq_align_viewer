<script>
  import { AA_COLORS, AA_INFO, AA_GROUPS, getResidueTextColor } from '../colors.js';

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
    class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    on:click={handleBackdropClick}
    on:keydown={handleKeydown}
    role="dialog"
    aria-modal="true"
    aria-labelledby="legend-modal-title"
    tabindex="-1"
  >
    <!-- Modal Dialog -->
    <div
      class="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in-95 duration-150"
    >
      <!-- Close Button -->
      <button
        type="button"
        on:click={onClose}
        class="absolute right-5 top-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center text-sm transition-all"
        aria-label="Close amino acid legend modal"
      >
        ✕
      </button>

      <!-- Modal Header -->
      <div class="mb-6">
        <div class="flex items-center gap-2 mb-1">
          <span class="w-3 h-3 rounded-full bg-purple-500"></span>
          <h2 id="legend-modal-title" class="text-lg font-bold text-slate-800">
            Amino Acid Pastel Color Mapping (All 26 Letters)
          </h2>
        </div>
        <p class="text-xs text-slate-500">
          Individual pastel coloring assigned to standard and rare amino acids plus indels.
        </p>
      </div>

      <!-- Categories & Residues Grid -->
      <div class="space-y-6">
        {#each AA_GROUPS as group}
          <div class="border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
            <div class="flex items-center justify-between mb-3">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {group.name}
                </h3>
                <p class="text-[11px] text-slate-400">{group.description}</p>
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {#each group.members as char}
                {@const color = AA_COLORS[char]}
                {@const info = AA_INFO[char]}
                {@const freq = counts[char] || 0}
                <div class="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200/60 shadow-2xs">
                  <!-- Swatch -->
                  <div
                    class="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-xs border border-black/5 shadow-2xs"
                    style="background-color: {color}; color: {getResidueTextColor(char)};"
                  >
                    {char}
                  </div>
                  <!-- Label -->
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-bold text-slate-800">{info?.code3 || char}</span>
                      {#if freq > 0}
                        <span class="text-[10px] px-1 py-0.2 rounded bg-purple-50 text-purple-700 font-mono">
                          {freq}x
                        </span>
                      {/if}
                    </div>
                    <div class="text-[10px] text-slate-500 truncate" title="{info?.name} ({info?.colorName})">
                      {info?.colorName || color}
                    </div>
                    <div class="text-[9px] font-mono text-slate-400">
                      {color}
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/each}

        <!-- Gap and Special Indel -->
        <div class="border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Alignment Gaps
          </h3>
          <div class="flex items-center gap-3 p-2 rounded-xl bg-white border border-slate-200/60 shadow-2xs max-w-xs">
            <div
              class="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-xs border border-slate-200"
              style="background-color: #F1F3F5; color: #94A3B8;"
            >
              -
            </div>
            <div>
              <div class="text-xs font-bold text-slate-800">Gap Residue (-)</div>
              <div class="text-[10px] text-slate-500">Neutral Light Gray (#F1F3F5)</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="mt-6 pt-4 border-t border-slate-100 flex justify-end">
        <button
          type="button"
          on:click={onClose}
          class="px-5 py-2 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition-all"
        >
          Close Legend
        </button>
      </div>
    </div>
  </div>
{/if}
