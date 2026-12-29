type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window { turnstile?: Turnstile }
}

let loading: Promise<void> | undefined;
function load() {
  return loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      loading = undefined;
      reject(new Error('Verification unavailable'));
    };
    document.head.append(script);
  });
}

// Render a new single-use challenge per submission. Never cache tokens.
export async function challenge(element: HTMLElement, sitekey: string, signal: AbortSignal) {
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(90000)]);
  let widget: string | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      timeout.addEventListener('abort', () => reject(timeout.reason), { once: true });
      load().then(() => {
        timeout.throwIfAborted();
        widget = window.turnstile!.render(element, {
          sitekey, action: 'chat', appearance: 'interaction-only', size: 'flexible',
          callback: resolve, 'error-callback': () => reject(), 'expired-callback': () => reject(),
        });
      }).catch(reject);
    });
  } finally {
    if (widget !== undefined) window.turnstile?.remove(widget);
  }
}
