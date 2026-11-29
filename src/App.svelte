<script>
  import { onMount } from 'svelte';
  import Header from './lib/components/Header.svelte';
  import Sidebar from './lib/components/Sidebar.svelte';
  import StatsPanel from './lib/components/StatsPanel.svelte';
  import AlignmentViewer from './lib/components/AlignmentViewer.svelte';
  import LegendModal from './lib/components/LegendModal.svelte';
  import MobileView from './lib/components/MobileView.svelte';
  import { parseAlignment, chunkAlignment } from './lib/parser.js';
  import { SAMPLES } from './lib/sampleData.js';
  import { exportToPdf } from './lib/pdfExport.js';

  // App State
  let rawText = SAMPLES[0].data;
  let activeSampleId = SAMPLES[0].id;
  let currentFileName = 'hba_vs_hbb.water';

  // Display Settings
  let colorEnabled = true;
  let colorMode = 'all'; // 'all' | 'matches' | 'mismatches' | 'gaps'
  let blockSize = 50; // residues per line
  let showCoordinates = true;
  let showConsensus = true;
  let searchQuery = '';

  // UI Modals & Feedback
  let isLegendOpen = false;
  let isExportingPdf = false;
  let exportStatusText = '';
  let toast = null;
  let toastTimer = null;

  // Step-by-step reactive alignment parsing
  $: alignmentData = parseAlignment(rawText);
  $: blocks = alignmentData.isValid ? chunkAlignment(alignmentData, blockSize) : [];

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
    currentFileName = `${sample.id}.txt`;
    rawText = sample.data;
    showToast(`Loaded sample: ${sample.name}`, 'success');
  }

  // Handle file upload (.txt, .aln, etc.)
  function handleFileUpload(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      if (typeof text === 'string') {
        rawText = text;
        activeSampleId = '';
        currentFileName = file.name;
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
    rawText = text;
    activeSampleId = '';
    currentFileName = 'pasted_alignment.txt';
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
    const filename = `Pairwise_${safeQuery}_vs_${safeTarget}.pdf`;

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
<div class="hidden lg:flex min-h-screen bg-[#FAF9F6] flex-col selection:bg-purple-100 selection:text-purple-900">
  <!-- Top Navigation & Header -->
  <Header
    samples={SAMPLES}
    {activeSampleId}
    onSelectSample={handleSelectSample}
    onExportPdf={handleExportPdf}
    onOpenLegend={() => (isLegendOpen = true)}
    {isExportingPdf}
    {exportStatusText}
  />

  <!-- Main Container -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      <!-- Left Panel / Sidebar (File upload, controls, display settings) -->
      <div class="lg:col-span-4 xl:col-span-3">
        <Sidebar
          onFileUpload={handleFileUpload}
          onPasteSubmit={handlePasteSubmit}
          bind:colorEnabled
          bind:colorMode
          bind:blockSize
          bind:showCoordinates
          bind:showConsensus
          bind:searchQuery
          {rawText}
          {currentFileName}
        />
      </div>

      <!-- Right Panel / Main Viewport -->
      <div class="lg:col-span-8 xl:col-span-9 flex flex-col">
        {#if alignmentData.isValid}
          <!-- Statistics Cards Panel -->
          <StatsPanel metadata={alignmentData.metadata} />

          <!-- Alignment Blocks Visualization -->
          <AlignmentViewer
            {blocks}
            metadata={alignmentData.metadata}
            {colorEnabled}
            {colorMode}
            {showCoordinates}
            {showConsensus}
            {searchQuery}
          />
        {:else}
          <!-- Error or Invalid File State -->
          <div class="bg-white/80 rounded-2xl border border-rose-200/80 p-8 shadow-xs text-center backdrop-blur-xs">
            <div class="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 class="text-base font-bold text-slate-800 mb-1">
              Parsing Error
            </h3>
            <p class="text-xs text-slate-500 max-w-md mx-auto mb-4">
              {alignmentData.error || 'The provided file or text could not be parsed as a recognized pairwise alignment format.'}
            </p>
            <button
              on:click={() => handleSelectSample(SAMPLES[0])}
              class="px-4 py-2 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition-all"
            >
              Reset to Sample Alignment
            </button>
          </div>
        {/if}
      </div>

    </div>
  </main>

  <!-- Footer -->
  <footer class="mt-auto py-5 border-t border-slate-200/60 bg-white/50 text-center text-xs text-slate-400">
    <div class="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
      <div class="flex items-center gap-1 text-[11px]">
        <span>PairWise Sequence Alignment Viewer</span>
        <span>•</span>
        <span>Soft Minimalist Pastel Design</span>
      </div>
      <div class="text-[11px] text-slate-400">
        Compatible with Vercel & Client-Side Browsers
      </div>
    </div>
  </footer>

  <!-- Amino Acid Color Legend Modal -->
  <LegendModal
    isOpen={isLegendOpen}
    onClose={() => (isLegendOpen = false)}
    {alignmentData}
  />

  <!-- Toast Notification -->
  {#if toast}
    <div class="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-5 duration-200 {toast.type === 'error' ? 'bg-rose-50 text-rose-800 border-rose-200' : toast.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-900 text-white border-slate-800'}">
      <span>{toast.msg}</span>
    </div>
  {/if}
</div>
