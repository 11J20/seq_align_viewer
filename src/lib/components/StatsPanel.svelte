<script>
  export let metadata = {};
</script>

<div class="bg-white/80 rounded-2xl border border-slate-200/80 p-5 shadow-xs backdrop-blur-xs mb-6">
  <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 gap-2">
    <div>
      <div class="flex items-center gap-2">
        <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
        <h2 class="text-sm font-bold uppercase tracking-wider text-slate-800">
          Alignment Statistics & Metrics
        </h2>
      </div>
      <p class="text-xs text-slate-500 mt-0.5">
        Comparing <span class="font-semibold text-slate-700">{metadata.queryName || 'Query'}</span> ({metadata.queryLength || 0} aa)
        vs <span class="font-semibold text-slate-700">{metadata.targetName || 'Target'}</span> ({metadata.targetLength || 0} aa)
      </p>
    </div>

    <!-- Badge info -->
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium">
        Program: <strong class="text-slate-800">{metadata.program || 'N/A'}</strong>
      </span>
      <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium">
        Matrix: <strong class="text-slate-800">{metadata.matrix || 'N/A'}</strong>
      </span>
      <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium">
        Length: <strong class="text-slate-800">{metadata.length || 0} cols</strong>
      </span>
    </div>
  </div>

  <!-- Primary Metric Cards (Soft Pastel Themed) -->
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    <!-- Identity Card (Pastel Pink / Coral accent) -->
    <div class="bg-gradient-to-br from-rose-50/70 to-pink-50/50 rounded-xl p-3.5 border border-pink-200/60 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-rose-800/80 font-medium mb-1">
        <span>Identity</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-pink-200/60 text-pink-900">
          {metadata.identityCount ?? 0}/{metadata.length ?? 0}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight font-mono">
          {metadata.identityPct ?? 0}%
        </span>
      </div>
      <div class="w-full bg-pink-100/80 rounded-full h-1.5 mt-2 overflow-hidden">
        <div
          class="bg-gradient-to-r from-pink-400 to-rose-400 h-1.5 rounded-full transition-all duration-500"
          style="width: {Math.min(100, metadata.identityPct || 0)}%"
        ></div>
      </div>
      <p class="text-[11px] text-slate-400 mt-1.5">Identical amino acid matches</p>
    </div>

    <!-- Similarity Card (Pastel Ice Blue / Periwinkle accent) -->
    <div class="bg-gradient-to-br from-blue-50/70 to-indigo-50/50 rounded-xl p-3.5 border border-blue-200/60 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-blue-800/80 font-medium mb-1">
        <span>Similarity</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-blue-200/60 text-blue-900">
          {metadata.similarityCount ?? 0}/{metadata.length ?? 0}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight font-mono">
          {metadata.similarityPct ?? 0}%
        </span>
      </div>
      <div class="w-full bg-blue-100/80 rounded-full h-1.5 mt-2 overflow-hidden">
        <div
          class="bg-gradient-to-r from-sky-400 to-indigo-400 h-1.5 rounded-full transition-all duration-500"
          style="width: {Math.min(100, metadata.similarityPct || 0)}%"
        ></div>
      </div>
      <p class="text-[11px] text-slate-400 mt-1.5">Identical + conservative substitutions</p>
    </div>

    <!-- Gaps Card (Pastel Mint / Slate accent) -->
    <div class="bg-gradient-to-br from-emerald-50/70 to-teal-50/50 rounded-xl p-3.5 border border-emerald-200/60 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-emerald-800/80 font-medium mb-1">
        <span>Gaps</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-200/60 text-emerald-900">
          {metadata.gapsCount ?? 0}/{metadata.length ?? 0}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight font-mono">
          {metadata.gapsPct ?? 0}%
        </span>
      </div>
      <div class="w-full bg-emerald-100/80 rounded-full h-1.5 mt-2 overflow-hidden">
        <div
          class="bg-gradient-to-r from-emerald-400 to-teal-400 h-1.5 rounded-full transition-all duration-500"
          style="width: {Math.min(100, metadata.gapsPct || 0)}%"
        ></div>
      </div>
      <p class="text-[11px] text-slate-400 mt-1.5">Indel insertions / deletions ('-')</p>
    </div>

    <!-- Score Card (Pastel Lavender / Purple accent) -->
    <div class="bg-gradient-to-br from-purple-50/70 to-violet-50/50 rounded-xl p-3.5 border border-purple-200/60 transition-all hover:shadow-xs">
      <div class="flex items-center justify-between text-xs text-purple-800/80 font-medium mb-1">
        <span>Alignment Score</span>
        <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-purple-200/60 text-purple-900">
          Gap: {metadata.gapPenalty || '10.0'} / {metadata.extendPenalty || '0.5'}
        </span>
      </div>
      <div class="flex items-baseline gap-1.5 my-1">
        <span class="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight font-mono">
          {metadata.score !== 'N/A' ? metadata.score : '—'}
        </span>
      </div>
      <div class="w-full bg-purple-100/80 rounded-full h-1.5 mt-2 overflow-hidden">
        <div class="bg-gradient-to-r from-purple-400 to-violet-400 h-1.5 rounded-full w-full"></div>
      </div>
      <p class="text-[11px] text-slate-400 mt-1.5">Optimization objective score</p>
    </div>
  </div>
</div>
