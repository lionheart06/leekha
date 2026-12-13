type InstallEvent = Event & { prompt: () => Promise<unknown> };

let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();

function set(event: InstallEvent | null) {
  pending = event;
  listeners.forEach((listener) => listener());
}

// Listened for at load, as the event can fire before any screen is showing.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  set(event as InstallEvent);
});
window.addEventListener('appinstalled', () => set(null));

export const installPrompt = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get: () => pending,
  /** A prompt can only be shown once. */
  async show() {
    const event = pending;
    set(null);
    await event?.prompt();
  },
};
