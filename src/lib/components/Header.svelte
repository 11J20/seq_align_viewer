<script>
  import { theme, toggleTheme } from '../theme.js';
</script>

<header
  class="bg-gradient-to-r from-[#F5F5F5] via-[#D3D3D3]/70 to-[#F5F5F5] dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900 border-b border-[#C0C0C0]/60 dark:border-neutral-700/60 shadow-sm backdrop-blur-md sticky top-0 z-30"
>
  <div class="w-full px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
    <!-- Brand / Title -->
    <div class="flex items-center gap-3">
      <h1 class="text-xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100">
        saishōgen
      </h1>
    </div>

    <!-- Dark Mode Toggle -->
    <button
      on:click={toggleTheme}
      class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/80 dark:bg-neutral-800 hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 border border-[#C0C0C0] dark:border-neutral-700 shadow-2xs transition-all active:scale-95"
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
    >
      {#if $theme === 'dark'}
        <!-- Sun (switch to light) -->
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4" />
          <path stroke-linecap="round" d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" />
        </svg>
      {:else}
        <!-- Moon (switch to dark) -->
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      {/if}
    </button>
  </div>
</header>
