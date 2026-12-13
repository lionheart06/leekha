import { useSyncExternalStore } from 'react';
import { installPrompt } from './installPrompt';

function isInstalled() {
  const standalone = (navigator as { standalone?: boolean }).standalone;
  return standalone || window.matchMedia?.('(display-mode: standalone)').matches;
}

// iPadOS calls itself a Mac, but has a touch screen.
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export function InstallHelp() {
  const prompt = useSyncExternalStore(installPrompt.subscribe, installPrompt.get);

  if (isInstalled()) return null;
  if (prompt) {
    return (
      <button className="install" onClick={() => void installPrompt.show()}>
        Install app
      </button>
    );
  }
  if (!isIos()) return null;
  return (
    <p className="notice">
      To install, tap Share, then Add to Home Screen. Do it before you start scoring, because games
      saved in the browser don’t carry over to the installed app.
    </p>
  );
}
