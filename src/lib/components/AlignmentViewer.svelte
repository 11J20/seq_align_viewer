<script>
  import { AA_INFO, getResidueColor, getResidueTextColor } from '../colors.js';

  export let blocks = [];
  export let metadata = {};
  export let colorEnabled = true;
  export let colorMode = 'all'; // 'all' | 'matches' | 'mismatches' | 'gaps'
  export let showCoordinates = true;
  export let showConsensus = true;
  export let searchQuery = '';

  // Tooltip state
  let hoveredResidue = null;
  let tooltipX = 0;
  let tooltipY = 0;

  function handleResidueFocus(col, type, event) {
    const char = type === 'query' ? col.qChar : col.tChar;
    const coord = type === 'query' ? col.qCoord : col.tCoord;
    const info = AA_INFO[char.toUpperCase()] || {
      name: char === '-' ? 'Gap' : 'Unknown',
      code3: char === '-' ? 'Gap' : '???',
      group: 'Standard Residue',
      colorName: 'Neutral'
    };

    const rect = event.currentTarget.getBoundingClientRect();
    tooltipX = rect.left + rect.width / 2;
    tooltipY = rect.top - 8;

    hoveredResidue = {
      type,
      char: char.toUpperCase(),
      coord,
      colIndex: col.columnIndex,
      qChar: col.qChar,
      tChar: col.tChar,
      mChar: col.mChar,
      isIdentical: col.isIdentical,
      isSimilar: col.isSimilar,
      isGap: col.isGap,
      name: info.name,
      code3: info.code3,
      group: info.group,
      colorName: info.colorName,
      colorHex: getResidueColor(char)
    };
  }

  function handleResidueBlur() {
    hoveredResidue = null;
  }

  // Determine if a residue cell should receive its pastel color background
  function shouldColor(col, char) {
    if (!colorEnabled) return false;
    if (char === '-') return true; // neutral gray

    if (colorMode === 'all') return true;
    if (colorMode === 'matches') return col.isIdentical || col.isSimilar;
    if (colorMode === 'mismatches') return !col.isIdentical && !col.isSimilar && !col.isGap;
    if (colorMode === 'gaps') return col.isGap;
    return true;
  }

  // Reactive motif search matching: compute matching column indices for query and target
  $: cleanSearch = searchQuery ? searchQuery.trim().toUpperCase() : '';

  $: searchMatches = computeSearchMatches(blocks, cleanSearch);

  function computeSearchMatches(allBlocks, motif) {
    const qMatches = new Set();
    const tMatches = new Set();
    if (!motif || motif.length < 2 || !allBlocks || allBlocks.length === 0) {
      return { qMatches, tMatches };
    }

    // Flatten columns to full sequences
    const allCols = [];
    allBlocks.forEach(b => {
      b.columns.forEach(c => allCols.push(c));
    });

    const fullQ = allCols.map(c => c.qChar.toUpperCase()).join('');
    const fullT = allCols.map(c => c.tChar.toUpperCase()).join('');

    let idx = fullQ.indexOf(motif);
    while (idx !== -1) {
      for (let i = idx; i < idx + motif.length; i++) {
        qMatches.add(allCols[i]?.columnIndex);
      }
      idx = fullQ.indexOf(motif, idx + 1);
    }

    idx = fullT.indexOf(motif);
    while (idx !== -1) {
      for (let i = idx; i < idx + motif.length; i++) {
        tMatches.add(allCols[i]?.columnIndex);
      }
      idx = fullT.indexOf(motif, idx + 1);
    }

    return { qMatches, tMatches };
  }
</script>

<div id="alignment-visualization-viewport" class="bg-white/90 rounded-2xl border border-slate-200/80 p-5 sm:p-7 shadow-xs backdrop-blur-xs relative">
  <!-- Viewport Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-slate-100 gap-3">
    <div>
      <h2 class="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
        Alignment Visualization
      </h2>
      <p class="text-xs text-slate-400 mt-0.5">
        Monospaced sequential blocks • {blocks.length} block{blocks.length === 1 ? '' : 's'} total
        {#if cleanSearch && (searchMatches.qMatches.size > 0 || searchMatches.tMatches.size > 0)}
          • <span class="text-purple-600 font-semibold">Motif "{cleanSearch}" highlighted</span>
        {/if}
      </p>
    </div>

    <!-- Alignment legend pills summary -->
    <div class="flex items-center gap-2.5 text-xs text-slate-500 font-mono">
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200/60 text-emerald-800 text-[11px]">
        <span class="font-bold">|</span> Identity
      </span>
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200/60 text-blue-800 text-[11px]">
        <span class="font-bold">:</span> Similar
      </span>
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[11px]">
        <span class="font-bold">-</span> Gap
      </span>
    </div>
  </div>

  <!-- Sequential Blocks List -->
  {#if blocks.length === 0}
    <div class="py-16 text-center text-slate-400">
      <p class="text-sm">No alignment blocks to display.</p>
      <p class="text-xs mt-1 text-slate-400">Upload an alignment file or click one of the quick samples above.</p>
    </div>
  {:else}
    <div class="space-y-8 font-mono select-text">
      {#each blocks as block (block.blockIndex)}
        <div class="alignment-block group rounded-xl p-3 sm:p-4 bg-slate-50/50 hover:bg-slate-50/90 transition-colors border border-slate-100">
          <!-- Block Subheader: Range & Indices -->
          <div class="flex items-center justify-between text-[11px] text-slate-400 mb-2.5 font-sans">
            <span class="font-semibold text-slate-600">
              Block {block.blockIndex}
            </span>
            <span>
              Cols {block.startColumn + 1}–{block.endColumn} of {metadata.length || metadata.totalColumns || block.endColumn}
            </span>
          </div>

          <!-- Alignment Lines Container (Allows smooth horizontal scroll if block width > screen) -->
          <div class="overflow-x-auto pb-1.5 pt-0.5">
            <div class="inline-block min-w-full align-middle">
              
              <!-- 1. QUERY SEQUENCE ROW -->
              <div class="flex items-center gap-2.5 mb-1">
                <!-- Query ID label -->
                <div class="w-28 sm:w-36 shrink-0 text-right pr-2 truncate text-xs font-semibold text-slate-700 font-sans" title={metadata.queryName || 'Query'}>
                  {metadata.queryName || 'Query'}
                </div>

                <!-- Query Start Coordinate -->
                {#if showCoordinates}
                  <div class="w-10 sm:w-12 shrink-0 text-right text-[11px] text-slate-400 font-mono">
                    {block.qStart ?? ''}
                  </div>
                {/if}

                <!-- Query Residues Grid -->
                <div class="flex items-center gap-[2px] sm:gap-[3px]">
                  {#each block.columns as col (col.columnIndex + '-q')}
                    {@const isColored = shouldColor(col, col.qChar)}
                    {@const isHit = searchMatches.qMatches.has(col.columnIndex)}
                    {@const bgCol = isColored ? col.qColor : '#F8FAFC'}
                    {@const textCol = isColored ? getResidueTextColor(col.qChar) : '#64748B'}
                    <span
                      role="button"
                      tabindex="0"
                      aria-label="Query residue {col.qChar} at position {col.qCoord ?? 'gap'}"
                      class="residue-cell inline-flex items-center justify-center w-5 sm:w-6 h-6 sm:h-7 rounded text-[11px] sm:text-xs font-bold uppercase select-none cursor-pointer border {isHit ? 'ring-2 ring-purple-500 scale-110 z-10 shadow-sm' : isColored ? 'border-black/5 shadow-2xs' : 'border-slate-200/60'}"
                      style="background-color: {bgCol}; color: {textCol};"
                      on:mouseenter={(e) => handleResidueFocus(col, 'query', e)}
                      on:mouseleave={handleResidueBlur}
                      on:focus={(e) => handleResidueFocus(col, 'query', e)}
                      on:blur={handleResidueBlur}
                    >
                      {col.qChar}
                    </span>
                  {/each}
                </div>

                <!-- Query End Coordinate -->
                {#if showCoordinates}
                  <div class="w-10 sm:w-12 shrink-0 text-left text-[11px] text-slate-400 font-mono pl-1">
                    {block.qEnd ?? ''}
                  </div>
                {/if}
              </div>

              <!-- 2. CONSENSUS / MATCH ROW -->
              {#if showConsensus}
                <div class="flex items-center gap-2.5 mb-1">
                  <!-- Match label placeholder -->
                  <div class="w-28 sm:w-36 shrink-0"></div>

                  <!-- Coordinate spacer -->
                  {#if showCoordinates}
                    <div class="w-10 sm:w-12 shrink-0"></div>
                  {/if}

                  <!-- Match Symbols -->
                  <div class="flex items-center gap-[2px] sm:gap-[3px]">
                    {#each block.columns as col (col.columnIndex + '-m')}
                      {@const isPipe = col.mChar === '|' || col.mChar === '*'}
                      {@const isColon = col.mChar === ':'}
                      {@const isDot = col.mChar === '.'}
                      <span
                        class="inline-flex items-center justify-center w-5 sm:w-6 h-4 text-[11px] sm:text-xs font-bold select-none {isPipe ? 'text-emerald-600' : isColon ? 'text-blue-500' : isDot ? 'text-slate-400' : 'text-transparent'}"
                      >
                        {col.mChar || ' '}
                      </span>
                    {/each}
                  </div>

                  <!-- Coordinate spacer -->
                  {#if showCoordinates}
                    <div class="w-10 sm:w-12 shrink-0"></div>
                  {/if}
                </div>
              {/if}

              <!-- 3. TARGET SEQUENCE ROW -->
              <div class="flex items-center gap-2.5">
                <!-- Target ID label -->
                <div class="w-28 sm:w-36 shrink-0 text-right pr-2 truncate text-xs font-semibold text-slate-700 font-sans" title={metadata.targetName || 'Target'}>
                  {metadata.targetName || 'Target'}
                </div>

                <!-- Target Start Coordinate -->
                {#if showCoordinates}
                  <div class="w-10 sm:w-12 shrink-0 text-right text-[11px] text-slate-400 font-mono">
                    {block.tStart ?? ''}
                  </div>
                {/if}

                <!-- Target Residues Grid -->
                <div class="flex items-center gap-[2px] sm:gap-[3px]">
                  {#each block.columns as col (col.columnIndex + '-t')}
                    {@const isColored = shouldColor(col, col.tChar)}
                    {@const isHit = searchMatches.tMatches.has(col.columnIndex)}
                    {@const bgCol = isColored ? col.tColor : '#F8FAFC'}
                    {@const textCol = isColored ? getResidueTextColor(col.tChar) : '#64748B'}
                    <span
                      role="button"
                      tabindex="0"
                      aria-label="Target residue {col.tChar} at position {col.tCoord ?? 'gap'}"
                      class="residue-cell inline-flex items-center justify-center w-5 sm:w-6 h-6 sm:h-7 rounded text-[11px] sm:text-xs font-bold uppercase select-none cursor-pointer border {isHit ? 'ring-2 ring-purple-500 scale-110 z-10 shadow-sm' : isColored ? 'border-black/5 shadow-2xs' : 'border-slate-200/60'}"
                      style="background-color: {bgCol}; color: {textCol};"
                      on:mouseenter={(e) => handleResidueFocus(col, 'target', e)}
                      on:mouseleave={handleResidueBlur}
                      on:focus={(e) => handleResidueFocus(col, 'target', e)}
                      on:blur={handleResidueBlur}
                    >
                      {col.tChar}
                    </span>
                  {/each}
                </div>

                <!-- Target End Coordinate -->
                {#if showCoordinates}
                  <div class="w-10 sm:w-12 shrink-0 text-left text-[11px] text-slate-400 font-mono pl-1">
                    {block.tEnd ?? ''}
                  </div>
                {/if}
              </div>

            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}

  <!-- Interactive Floating Tooltip -->
  {#if hoveredResidue}
    <div
      class="fixed z-50 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-2 bg-slate-900 text-white rounded-xl px-3 py-2 text-xs shadow-xl font-sans"
      style="left: {tooltipX}px; top: {tooltipY}px;"
    >
      <div class="flex items-center gap-2 mb-1">
        <span
          class="inline-block w-4 h-4 rounded text-[10px] font-bold text-center leading-4 font-mono uppercase"
          style="background-color: {hoveredResidue.colorHex}; color: {getResidueTextColor(hoveredResidue.char)};"
        >
          {hoveredResidue.char}
        </span>
        <span class="font-bold text-slate-100">
          {hoveredResidue.name} ({hoveredResidue.code3})
        </span>
        {#if hoveredResidue.coord !== null}
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-purple-300 font-mono">
            #{hoveredResidue.coord}
          </span>
        {/if}
      </div>
      <div class="text-[11px] text-slate-300 flex flex-col gap-0.5">
        <span>Group: <strong class="text-white">{hoveredResidue.group}</strong></span>
        <span>Pastel Color: <strong class="text-white">{hoveredResidue.colorName} ({hoveredResidue.colorHex})</strong></span>
        <span class="text-[10px] text-slate-400 pt-0.5 border-t border-slate-800 mt-0.5">
          Match Status:
          {#if hoveredResidue.isIdentical}
            <span class="text-emerald-400 font-semibold">Identical Match (|)</span>
          {:else if hoveredResidue.isSimilar}
            <span class="text-blue-400 font-semibold">Similar Substitution (:)</span>
          {:else if hoveredResidue.isGap}
            <span class="text-slate-400">Gap (-)</span>
          {:else}
            <span class="text-rose-400">Mismatch</span>
          {/if}
        </span>
      </div>
    </div>
  {/if}
</div>
