import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { UpdatePrompt } from './UpdatePrompt';

const sw = vi.hoisted(() => ({ needRefresh: false, dismiss: vi.fn(), update: vi.fn() }));

// The real module only exists in a browser with a service worker.
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [sw.needRefresh, sw.dismiss],
    updateServiceWorker: sw.update,
  }),
}));

beforeEach(() => {
  sw.needRefresh = false;
  sw.dismiss.mockClear();
  sw.update.mockClear();
});

describe('UpdatePrompt', () => {
  test('is hidden when there is no update', () => {
    const { container } = render(<UpdatePrompt />);
    expect(container).toBeEmptyDOMElement();
  });

  test('updates only when asked', async () => {
    sw.needRefresh = true;
    render(<UpdatePrompt />);
    expect(sw.update).not.toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Update' }));
    expect(sw.update).toHaveBeenCalledWith(true);
  });

  test('can be put off', async () => {
    sw.needRefresh = true;
    render(<UpdatePrompt />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Later' }));
    expect(sw.dismiss).toHaveBeenCalledWith(false);
    expect(sw.update).not.toHaveBeenCalled();
  });
});
