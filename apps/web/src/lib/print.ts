/**
 * Prints (or saves as PDF, from the browser's print dialog) one element of the page.
 * The `print-area` class makes the print stylesheet in index.css hide everything else.
 */
export function printElement(element: HTMLElement | null): void {
  if (!element) return;
  element.classList.add('print-area');
  const cleanup = () => {
    element.classList.remove('print-area');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}
