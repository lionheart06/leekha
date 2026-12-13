import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { InstallHelp } from './InstallHelp';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';
const asAgent = (ua: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
const standalone = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  act(() => void window.dispatchEvent(new Event('appinstalled')));
});

function offerInstall() {
  const prompt = vi.fn(async () => {});
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
  act(() => void window.dispatchEvent(event));
  return { event, prompt };
}

describe('InstallHelp', () => {
  test('shows nothing when the browser offers no way to install', () => {
    const { container } = render(<InstallHelp />);
    expect(container).toBeEmptyDOMElement();
  });

  test('offers an install button once the browser allows it', async () => {
    render(<InstallHelp />);
    const { event, prompt } = offerInstall();
    expect(event.defaultPrevented).toBe(true);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Install app' }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('explains Add to Home Screen on iOS', () => {
    asAgent(IPHONE);
    render(<InstallHelp />);
    expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
    expect(screen.getByText(/don’t carry over/)).toBeInTheDocument();
  });

  test('shows nothing inside the installed app', () => {
    asAgent(IPHONE);
    standalone(true);
    const { container } = render(<InstallHelp />);
    expect(container).toBeEmptyDOMElement();
  });
});
