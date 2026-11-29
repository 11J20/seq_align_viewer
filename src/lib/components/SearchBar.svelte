<script>
  export let value = '';
  export let placeholder = 'Search';
</script>

<div class="bg-white/80 dark:bg-neutral-800/60 rounded-2xl border border-neutral-200/80 dark:border-neutral-700 p-4 shadow-xs backdrop-blur-xs flex items-center gap-3">
  <svg class="w-4 h-4 text-neutral-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="7" />
    <path stroke-linecap="round" d="m20 20-3.5-3.5" />
  </svg>
  <input
    bind:value
    type="text"
    placeholder={placeholder}
    aria-label="Search"
    class="flex-1 bg-transparent text-sm font-mono uppercase text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none"
  />
  {#if value}
    <button
      on:click={() => (value = '')}
      aria-label="Clear search"
      class="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 text-xs shrink-0"
    >
      ✕
    </button>
  {/if}
</div>
