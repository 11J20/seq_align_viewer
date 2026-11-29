<script>
  import { AA_COLORS, AA_INFO, AA_GROUPS, getResidueTextColor, NT_STYLES, NT_INFO } from '../colors.js';

  export let counts = {};
</script>

<div class="space-y-6">
  {#each AA_GROUPS as group}
    <div class="border border-neutral-100 dark:border-neutral-600 rounded-2xl p-4 bg-neutral-50/50 dark:bg-neutral-700/40">
      <div class="flex items-center justify-between mb-3">
        <div>
          <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
            {group.name}
          </h3>
          <p class="text-[11px] text-neutral-400 dark:text-neutral-500">{group.description}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {#each group.members as char}
          {@const color = AA_COLORS[char]}
          {@const info = AA_INFO[char]}
          {@const freq = counts[char] || 0}
          <div class="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700 shadow-2xs">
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
                <span class="text-xs font-bold text-neutral-800 dark:text-neutral-100" title={info?.name}>{info?.code3 || char} ({char})</span>
                {#if freq > 0}
                  <span class="text-[10px] px-1 py-0.2 rounded bg-[#D3D3D3] dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-mono">
                    {freq}x
                  </span>
                {/if}
              </div>
              <div class="text-[10px] text-neutral-500 dark:text-neutral-400 truncate" title={info?.name}>
                {info?.name || 'Unknown'}
              </div>
              <div class="text-[9px] font-mono text-neutral-400 dark:text-neutral-500">
                {info?.group || '—'}
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/each}

  <!-- Nucleotide Legend (ATGC + U) -->
  <div class="border border-neutral-100 dark:border-neutral-600 rounded-2xl p-4 bg-slate-50/50 dark:bg-neutral-700/40">
    <div class="flex items-center justify-between mb-3">
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
          Nucleotides (DNA / RNA)
        </h3>
        <p class="text-[11px] text-neutral-400 dark:text-neutral-500">1 cell = 1 nucleotide • used in the Sequence Viewer and nucleotide alignments.</p>
      </div>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
      {#each Object.keys(NT_STYLES) as base}
        {@const s = NT_STYLES[base]}
        {@const freq = counts[base] || 0}
        <div class="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-neutral-600/60 border border-neutral-200/60 dark:border-neutral-500 shadow-2xs">
          <div
            class="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-xs border border-black/5 shadow-2xs"
            style="background-color: {s.bg}; color: {s.text};"
          >
            {base}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-neutral-800 dark:text-neutral-100">{base}</span>
              {#if freq > 0}
                <span class="text-[10px] px-1 py-0.2 rounded bg-[#D3D3D3] dark:bg-neutral-500/60 text-neutral-700 dark:text-neutral-200 font-mono">
                  {freq}x
                </span>
              {/if}
            </div>
            <div class="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
              {NT_INFO[base]?.name || base}
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Gap and Special Indel -->
  <div class="border border-neutral-100 dark:border-neutral-600 rounded-2xl p-4 bg-neutral-50/50 dark:bg-neutral-700/40">
    <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-200 mb-2">
      Alignment Gaps
    </h3>
    <div class="flex items-center gap-3 p-2 rounded-xl bg-white dark:bg-neutral-600/60 border border-neutral-200/60 dark:border-neutral-500 shadow-2xs max-w-xs">
      <div
        class="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-xs border border-neutral-200"
        style="background-color: #F1F3F5; color: #94A3B8;"
      >
        -
      </div>
      <div>
        <div class="text-xs font-bold text-neutral-800 dark:text-neutral-100">Gap Residue (-)</div>
        <div class="text-[10px] text-neutral-500 dark:text-neutral-400">Indel / unaligned position</div>
      </div>
    </div>
  </div>
</div>
