<script>
  export let metadata = {};
  export let advanced = null;

  // Advanced metrics disabled for now; flip to true to re-enable the section
  export let showAdvanced = false;

  $: adv = advanced || {};
</script>

<div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-5 shadow-xs backdrop-blur-xs mb-6">
  <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-neutral-100 dark:border-neutral-700 gap-2">
    <div>
      <div class="flex items-center gap-2">
        <span class="inline-block w-2.5 h-2.5 rounded-full bg-[#A9A9A9]"></span>
        <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-100">
          Alignment Statistics & Metrics
        </h2>
      </div>
      <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
        Comparing <span class="font-semibold text-neutral-700 dark:text-neutral-200">{metadata.queryName || 'Query'}</span> ({metadata.queryLength || 0} aa)
        vs <span class="font-semibold text-neutral-700 dark:text-neutral-200">{metadata.targetName || 'Target'}</span> ({metadata.targetLength || 0} aa)
      </p>
    </div>

    <!-- Badge info -->
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span class="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 font-medium">
        Program: <strong class="text-neutral-800 dark:text-neutral-100">{metadata.program || 'N/A'}</strong>
      </span>
      <span class="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 font-medium">
        Matrix: <strong class="text-neutral-800 dark:text-neutral-100">{metadata.matrix || 'N/A'}</strong>
      </span>
    </div>
  </div>

  <!-- Primary Metric Cards (Soft Pastel Themed) -->
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    <!-- Identity Card -->
    <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
        <span>Identity</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#D3D3D3] dark:bg-neutral-600/80 text-neutral-700 dark:text-neutral-100">
          {metadata.identityCount ?? 0}/{metadata.length ?? 0}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">
          {metadata.identityPct ?? 0}%
        </span>
      </div>
      <div class="w-full bg-[#D3D3D3] dark:bg-neutral-600/60 rounded-full h-1.5 mt-2 overflow-hidden">
        <div
          class="bg-[#A9A9A9] dark:bg-neutral-300 h-1.5 rounded-full transition-all duration-500"
          style="width: {Math.min(100, metadata.identityPct || 0)}%"
        ></div>
      </div>
      <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Identical amino acid matches</p>
    </div>

    <!-- Similarity Card -->
    <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
        <span>Similarity</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#D3D3D3] dark:bg-neutral-600/80 text-neutral-700 dark:text-neutral-100">
          {metadata.similarityCount ?? 0}/{metadata.length ?? 0}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">
          {metadata.similarityPct ?? 0}%
        </span>
      </div>
      <div class="w-full bg-[#D3D3D3] dark:bg-neutral-600/60 rounded-full h-1.5 mt-2 overflow-hidden">
        <div
          class="bg-[#A9A9A9] dark:bg-neutral-300 h-1.5 rounded-full transition-all duration-500"
          style="width: {Math.min(100, metadata.similarityPct || 0)}%"
        ></div>
      </div>
      <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Identical + conservative substitutions</p>
    </div>

    <!-- Gaps Card -->
    <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
        <span>Gaps</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#D3D3D3] dark:bg-neutral-600/80 text-neutral-700 dark:text-neutral-100">
          {metadata.gapsCount ?? 0}/{metadata.length ?? 0}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">
          {metadata.gapsPct ?? 0}%
        </span>
      </div>
      <div class="w-full bg-[#D3D3D3] dark:bg-neutral-600/60 rounded-full h-1.5 mt-2 overflow-hidden">
        <div
          class="bg-[#A9A9A9] dark:bg-neutral-300 h-1.5 rounded-full transition-all duration-500"
          style="width: {Math.min(100, metadata.gapsPct || 0)}%"
        ></div>
      </div>
      <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Indel insertions / deletions ('-')</p>
    </div>

    <!-- Score Card (Silver / Grey accent) -->
    <div class="bg-gradient-to-br from-[#F5F5F5] to-[#D3D3D3]/40 dark:from-neutral-700/70 dark:to-neutral-700/30 rounded-xl p-3.5 border border-[#C0C0C0] dark:border-neutral-600 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-200 font-medium mb-1">
        <span>Alignment Score</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#D3D3D3] dark:bg-neutral-600/80 text-neutral-700 dark:text-neutral-100">
          Gap: {metadata.gapPenalty || '10.0'} / {metadata.extendPenalty || '0.5'}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-neutral-800 dark:text-neutral-100 tracking-tight font-mono">
          {metadata.score !== 'N/A' ? metadata.score : '—'}
        </span>
      </div>
      <div class="w-full bg-[#D3D3D3] dark:bg-neutral-600/60 rounded-full h-1.5 mt-2 overflow-hidden">
        <div class="bg-[#A9A9A9] dark:bg-neutral-300 h-1.5 rounded-full w-full"></div>
      </div>
      <p class="text-[11px] text-neutral-400 dark:text-neutral-400 mt-1.5">Optimization objective score</p>
    </div>
  </div>

  <!-- Advanced Metrics (disabled by default; toggle showAdvanced to display) -->
  {#if showAdvanced}
  <div class="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-700">
    <h3 class="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 flex items-center gap-2 mb-3">
      <svg class="w-4 h-4 text-[#A9A9A9]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
      Advanced Metrics
    </h3>
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Aligned coverage</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.coveragePct ?? 0}%</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">{adv.alignedColumns ?? 0} gap-free columns</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Gap openings</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.gapOpeningsQuery ?? 0} / {adv.gapOpeningsTarget ?? 0}</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Query / Target indel segments</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Longest gap</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.longestGapQuery ?? 0} / {adv.longestGapTarget ?? 0}</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Max consecutive '-' (Q / T)</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Mismatches</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.mismatches ?? 0}</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Non-identical, non-gap columns</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Longest identical run</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.longestIdenticalRun ?? 0} aa</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Conserved stretch (100% identity)</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Longest aligned stretch</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.longestAlignedStretch ?? 0} aa</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Gap-free contiguous block</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Avg column entropy</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">{adv.avgColumnEntropy ?? 0} bits</p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Shannon entropy, gap-free columns</p>
      </div>
      <div class="rounded-xl p-3 bg-[#F5F5F5] dark:bg-neutral-700/50 border border-[#D3D3D3] dark:border-neutral-600">
        <p class="text-[10px] uppercase tracking-wider text-neutral-400 dark:text-neutral-400 font-semibold">Normalized score</p>
        <p class="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-mono mt-0.5">
          {adv.normalizedScore ?? '—'}
        </p>
        <p class="text-[10px] text-neutral-400 dark:text-neutral-500">Raw score per aligned column</p>
      </div>
    </div>
  </div>
  {/if}
</div>
