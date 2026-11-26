import mermaid from 'mermaid';

let initialized = false;

function ensureInitialized(): void {
  if (initialized) {
    return;
  }
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'default',
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  });
  initialized = true;
}

function markFailures(nodes: HTMLElement[]): void {
  for (const node of nodes) {
    if (!node.querySelector('svg')) {
      node.closest('.diagram')?.classList.add('diagram--error');
    }
  }
}

export async function renderMermaidIn(container: HTMLElement): Promise<void> {
  const nodes = Array.from(
    container.querySelectorAll<HTMLElement>('pre.mermaid:not([data-processed])'),
  );
  if (nodes.length === 0) {
    return;
  }
  ensureInitialized();
  try {
    await mermaid.run({ nodes, suppressErrors: true });
  } catch {
    // Keep the source visible when a diagram cannot be rendered.
  }
  markFailures(nodes);
}

export async function renderMermaidInHtml(html: string): Promise<string> {
  if (!html.includes('class="mermaid"')) {
    return html;
  }
  ensureInitialized();

  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '1024px';
  container.innerHTML = html;
  document.body.appendChild(container);

  const nodes = Array.from(container.querySelectorAll<HTMLElement>('pre.mermaid'));
  try {
    await mermaid.run({ nodes, suppressErrors: true });
  } catch {
    // Export the source when a diagram cannot be rendered.
  }
  markFailures(nodes);
  const rendered = container.innerHTML;
  container.remove();
  return rendered;
}
