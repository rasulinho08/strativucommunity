/**
 * Runs before first paint so the page never flashes the wrong theme: the visitor's saved
 * choice ("light" / "dark"), otherwise their operating-system setting.
 */
export const THEME_STORAGE_KEY = 'strativu-theme';

const script = `(function(){try{var k='${THEME_STORAGE_KEY}';var s=localStorage.getItem(k);var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light';}catch(_){}})();`;

export function ThemeScript() {
  // Static string, no user input.
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
