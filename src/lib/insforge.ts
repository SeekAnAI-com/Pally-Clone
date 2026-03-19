import { createClient } from '@insforge/sdk';

const INSFORGE_URL = import.meta.env.VITE_INSFORGE_URL as string;
const INSFORGE_ANON_KEY = import.meta.env.VITE_INSFORGE_ANON_KEY as string;

if (!INSFORGE_URL || !INSFORGE_ANON_KEY) {
  console.warn(
    '[InsForge] Missing VITE_INSFORGE_URL or VITE_INSFORGE_ANON_KEY. Backend features will not work.',
  );
}

export const insforge = createClient({
  baseUrl: INSFORGE_URL,
  anonKey: INSFORGE_ANON_KEY,
});
