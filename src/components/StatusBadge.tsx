import { useEffect, useState } from 'react';
import { localDb } from '../core/db';

export function StatusBadge() {
  const [online, setOnline] = useState(navigator.onLine);
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    const updateStatus = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    const timer = setInterval(async () => {
      const count = await localDb.sync_queue.count();
      setPendentes(count);
    }, 3000);

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
      clearInterval(timer);
    };
  }, []);

  if (online && pendentes === 0) {
    return <span className="px-2 py-1 text-xs rounded-full bg-green-600/20 text-green-400 font-medium">● Online</span>;
  }
  if (online && pendentes > 0) {
    return <span className="px-2 py-1 text-xs rounded-full bg-yellow-600/20 text-yellow-400 font-medium">↻ Sincronizando ({pendentes})</span>;
  }
  return <span className="px-2 py-1 text-xs rounded-full bg-red-600/20 text-red-400 font-medium">○ Offline ({pendentes} fila)</span>;
}
