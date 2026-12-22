/* Light and dark theme. Runs in <head>, so the first paint already has the right colours.
   data-theme on <html> picks the palette in style.css. It follows the device; only a choice that differs from the device is remembered. */
const KUNCI_TEMA = 'belajar-bayes-tema', akar = document.documentElement, gelap = matchMedia('(prefers-color-scheme: dark)');
const temaPerangkat = () => (gelap.matches ? 'dark' : 'light');
let pilihanTema = null;
try { pilihanTema = localStorage.getItem(KUNCI_TEMA); } catch { /* storage may be blocked */ }

const pasangTema = () => { akar.dataset.theme = pilihanTema ?? temaPerangkat(); };
function gantiTema() {
  const baru = akar.dataset.theme === 'dark' ? 'light' : 'dark';
  pilihanTema = baru === temaPerangkat() ? null : baru;
  try { pilihanTema ? localStorage.setItem(KUNCI_TEMA, pilihanTema) : localStorage.removeItem(KUNCI_TEMA); } catch { /* storage may be blocked */ }
  pasangTema();
}
gelap.addEventListener('change', pasangTema);
pasangTema();
