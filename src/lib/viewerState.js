import { writable } from 'svelte/store';
import { SAMPLES } from './sampleData.js';

/**
 * Shared viewer state — single source of truth for the loaded data,
 * so the desktop and mobile layouts stay in sync across resizes.
 * Starts empty: nothing is loaded until the user loads a sample or file.
 */
export const rawText = writable('');
export const sourceName = writable('');

// Shared selection window (slider / cell taps / search) — interoperable across views
export const selStart = writable(1);
export const selEnd = writable(7);
