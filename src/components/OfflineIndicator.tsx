import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

// Compact, accessible offline notice shown when the phone loses network connectivity
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2 text-xs font-medium flex items-center gap-2"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-amber-800" aria-hidden="true" />
      <span>Offline mode — app shell is ready, reconnect to generate a new plan.</span>
    </div>
  );
};
