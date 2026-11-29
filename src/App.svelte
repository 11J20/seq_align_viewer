<script>
  import { onMount } from 'svelte';
  import Header from './lib/components/Header.svelte';
  import Sidebar from './lib/components/Sidebar.svelte';
  import StatsPanel from './lib/components/StatsPanel.svelte';
  import AlignmentViewer from './lib/components/AlignmentViewer.svelte';
  import LinearGenomeView from './lib/components/LinearGenomeView.svelte';
  import SearchBar from './lib/components/SearchBar.svelte';
  import LegendModal from './lib/components/LegendModal.svelte';
  import MobileView from './lib/components/MobileView.svelte';
  import { parseAlignment, chunkAlignment, extractFastaSequence } from './lib/parser.js';
  import { rawText, sourceName } from './lib/viewerState.js';
  import { computeAdvancedStats } from './lib/stats.js';
  import { isNucleotideSequence } from './lib/colors.js';
  import './lib/theme.js';
  import { SAMPLES } from './lib/sampleData.js';
  import { exportToPdf } from './lib/pdfExport.js';

  // App State (loaded data lives in shared stores — seamless desktop <-> mobile)
  let activeSampleId = '';

  // Display Settings
  let colorMode = 'all'; // 'all' | 'matches' | 'mismatches' | 'gaps'
  let blockSize = 50; // residues per line
  let showCoordinates = true;
  let showConsensus = true;
  let searchInput = '';
  let searchQuery = '';
  let searchDebounce = null;
  let desktopView = 'linear'; // 'linear' | 'msa' — opens in Sequence Viewer

  // Debounce the motif search so the heavy residue grid doesn't re-render per keystroke
  $: if (searchInput !== searchQuery) {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => (searchQuery = searchInput), 150);
  }

  // UI Modals & Feedback
  let isLegendOpen = false;
  let isExportingPdf = false;
  let exportStatusText = '';
  let toast = null;
  let toastTimer = null;

  // Step-by-step reactive alignment parsing
  $: alignmentData = parseAlignment($rawText);
  $: blocks = alignmentData.isValid ? chunkAlignment(alignmentData, blockSize) : [];
  $: advancedStats = computeAdvancedStats(alignmentData);
  // Query sequence without gap characters, for the desktop Sequence Viewer.
  // Falls back to FASTA extraction for single-sequence (non-alignment) samples.
  $: linearSequence = alignmentData.isValid
    ? alignmentData.querySeq.replace(/-/g, '')
    : extractFastaSequence($rawText);
  // Nucleotide alignment -> NT pastel coding in the MSA view
  $: isNtAlignment = alignmentData.isValid && isNucleotideSequence(alignmentData.querySeq + alignmentData.targetSeq);

  function showToast(msg, type = 'info') {
    if (toastTimer) clearTimeout(toastTimer);
    toast = { msg, type };
    toastTimer = setTimeout(() => {
      toast = null;
    }, 3500);
  }

  // Handle sample selection
  function handleSelectSample(sample) {
    activeSampleId = sample.id;
    rawText.set(sample.data);
    sourceName.set(sample.name);
    showToast(`Loaded sample: ${sample.name}`, 'success');
  }

  // Handle file upload (.txt, .aln, etc.)
  function handleFileUpload(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      if (typeof text === 'string') {
        rawText.set(text);
        sourceName.set(file.name);
        activeSampleId = '';
        showToast(`Successfully imported ${file.name}`, 'success');
      }
    };
    reader.onerror = () => {
      showToast('Error reading file. Please try again.', 'error');
    };
    reader.readAsText(file);
  }

  // Handle fallback paste text
  function handlePasteSubmit(text) {
    rawText.set(text);
    sourceName.set('Pasted sequence');
    activeSampleId = '';
    showToast('Pasted alignment parsed successfully', 'success');
  }

  // Handle PDF Export
  async function handleExportPdf() {
    if (!alignmentData.isValid) {
      showToast('Cannot export invalid alignment to PDF', 'error');
      return;
    }

    isExportingPdf = true;
    exportStatusText = 'Initializing PDF...';

    const safeQuery = (alignmentData.metadata.queryName || 'Query').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeTarget = (alignmentData.metadata.targetName || 'Target').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `saishogen_${safeQuery}_vs_${safeTarget}.pdf`;

    try {
      await exportToPdf({
        elementId: 'alignment-visualization-viewport',
        filename,
        metadata: alignmentData.metadata,
        onProgress: (status) => {
          exportStatusText = status;
        }
      });
      showToast('PDF downloaded successfully!', 'success');
    } catch (err) {
      console.error('PDF Export Error:', err);
      showToast(`Export failed: ${err.message || 'Unknown error'}`, 'error');
    } finally {
      isExportingPdf = false;
      exportStatusText = '';
    }
  }
</script>

<!-- Mobile layout (small screens) -->
<div class="lg:hidden">
  <MobileView />
</div>

<!-- Desktop layout -->
<div class="hidden lg:flex min-h-screen bg-[#F5F5F5] dark:bg-[#0A0A0A] flex-col selection:bg-[#D3D3D3] selection:text-neutral-800">
  <!-- Top Navigation & Header -->
  <Header />

  <!-- Main Container -->
  <main class="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      <!-- Left Panel / Sidebar (File upload, controls, display settings) -->
      <div class="lg:col-span-3 xl:col-span-2">
        <Sidebar
          onFileUpload={handleFileUpload}
          onPasteSubmit={handlePasteSubmit}
          samples={SAMPLES}
          {activeSampleId}
          onSelectSample={handleSelectSample}
          onExportPdf={handleExportPdf}
          onOpenLegend={() => (isLegendOpen = true)}
          {isExportingPdf}
          {exportStatusText}
          desktopView={desktopView}
          bind:colorMode
          bind:blockSize
          bind:showCoordinates
          bind:showConsensus
          rawText={$rawText}
          currentFileName={$sourceName}
        />
      </div>

      <!-- Right Panel / Main Viewport -->
      <div class="lg:col-span-9 xl:col-span-10 flex flex-col">
        {#if alignmentData.isValid}
          {#if desktopView === 'msa'}
            <!-- Statistics Cards Panel -->
            <StatsPanel metadata={alignmentData.metadata} advanced={advancedStats} />

            <!-- Search bar -->
            <div class="mb-6">
              <SearchBar bind:value={searchInput} />
            </div>
          {/if}

          {#if desktopView === 'msa'}
            <!-- Visualization mode toggle -->
            <div class="mb-6 grid grid-cols-2 gap-1 p-1 bg-neutral-100 dark:bg-neutral-700/50 rounded-xl max-w-sm">
              <button
                on:click={() => (desktopView = 'linear')}
                class="py-2 text-xs font-semibold rounded-lg transition-all {desktopView === 'linear' ? 'bg-[#C0C0C0] dark:bg-neutral-400 text-neutral-900 shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}"
              >
                Sequence Viewer
              </button>
              <button
                on:click={() => (desktopView = 'msa')}
                class="py-2 text-xs font-semibold rounded-lg transition-all {desktopView === 'msa' ? 'bg-[#C0C0C0] dark:bg-neutral-400 text-neutral-900 shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}"
              >
                Alignment (MSA)
              </button>
            </div>

            <!-- Alignment Blocks Visualization -->
            <AlignmentViewer
              {blocks}
              metadata={alignmentData.metadata}
              {colorMode}
              isNt={isNtAlignment}
              {showCoordinates}
              {showConsensus}
              {searchQuery}
            />
          {:else}
            <!-- Sequence Viewer: Selected region card, search, toggle, then grid -->
            <LinearGenomeView sequence={linearSequence} searchQuery={searchQuery}>
              <div class="mb-6">
                <SearchBar bind:value={searchInput} />
              </div>
              <div class="mb-6 grid grid-cols-2 gap-1 p-1 bg-neutral-100 dark:bg-neutral-700/50 rounded-xl max-w-sm">
                <button
                  on:click={() => (desktopView = 'linear')}
                  class="py-2 text-xs font-semibold rounded-lg transition-all {desktopView === 'linear' ? 'bg-[#C0C0C0] dark:bg-neutral-400 text-neutral-900 shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}"
                >
                  Sequence Viewer
                </button>
                <button
                  on:click={() => (desktopView = 'msa')}
                  class="py-2 text-xs font-semibold rounded-lg transition-all {desktopView === 'msa' ? 'bg-[#C0C0C0] dark:bg-neutral-400 text-neutral-900 shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}"
                >
                  Alignment (MSA)
                </button>
              </div>
            </LinearGenomeView>
          {/if}
        {:else if linearSequence}
          <!-- Single-sequence (FASTA) sample: Sequence Viewer only -->
          <div class="mb-6">
            <SearchBar bind:value={searchInput} />
          </div>
          <LinearGenomeView sequence={linearSequence} searchQuery={searchQuery} />
        {:else if $rawText}
          <!-- Error or Invalid File State -->
          <div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-[#C0C0C0] dark:border-neutral-700 p-8 shadow-xs text-center backdrop-blur-xs">
            <div class="w-12 h-12 rounded-full bg-[#D3D3D3] dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center mx-auto mb-3">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 class="text-base font-bold text-neutral-800 dark:text-neutral-100 mb-1">
              Parsing Error
            </h3>
            <p class="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto mb-4">
              {alignmentData.error || 'The provided file or text could not be parsed as a recognized pairwise alignment format.'}
            </p>
            <button
              on:click={() => handleSelectSample(SAMPLES[0])}
              class="px-4 py-2 text-xs font-semibold rounded-xl bg-[#A9A9A9] hover:bg-[#8f8f8f] dark:bg-neutral-600 dark:hover:bg-neutral-500 text-white shadow-xs transition-all"
            >
              Reset to Sample Alignment
            </button>
          </div>
        {:else}
          <!-- Empty launch state: nothing loaded yet -->
          <div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-10 shadow-xs text-center backdrop-blur-xs">
            <div class="w-12 h-12 rounded-full bg-[#D3D3D3] dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center mx-auto mb-3">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <h3 class="text-base font-bold text-neutral-800 dark:text-neutral-100 mb-1">
              No data loaded
            </h3>
            <p class="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Load a sample from the sidebar or upload a sequence / alignment file to begin.
            </p>
          </div>
        {/if}
      </div>

    </div>
  </main>

  <!-- Legend Modal -->
  <!-- Amino Acid Color Legend Modal -->
  <LegendModal
    isOpen={isLegendOpen}
    onClose={() => (isLegendOpen = false)}
    {alignmentData}
  />

  <!-- Toast Notification -->
  {#if toast}
    <div class="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-medium backdrop-blur-md bg-neutral-900 dark:bg-neutral-700 text-white border-neutral-700 dark:border-neutral-600 animate-in slide-in-from-bottom-5 duration-200">
      <span>{toast.msg}</span>
    </div>
  {/if}
</div>
