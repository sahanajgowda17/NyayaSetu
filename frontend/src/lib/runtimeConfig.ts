/**
 * Central environment URL resolver.
 * IMPORTANT: Never defaults to http://localhost on a deployed HTTPS origin
 * (such as GitHub Pages https://sahanajgowda17.github.io/NyayaSetu/).
 */
const isLocalDev =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/$/, '') ?? '';
const rawAiBase = (import.meta.env.VITE_AI_API_BASE_URL as string | undefined)?.trim().replace(/\/$/, '') ?? '';

export const API_BASE_URL: string | null =
  rawApiBase || (isLocalDev ? 'http://localhost:5000' : null);

export const AI_API_BASE_URL: string | null =
  rawAiBase || (isLocalDev ? 'http://127.0.0.1:8000' : null);
