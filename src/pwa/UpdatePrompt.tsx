import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <div role="status" className="notice">
      <p>A new version is ready. Update between rounds.</p>
      <div className="choices">
        <button onClick={() => void updateServiceWorker(true)}>Update</button>
        <button onClick={() => setNeedRefresh(false)}>Later</button>
      </div>
    </div>
  );
}
