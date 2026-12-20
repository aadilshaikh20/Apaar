import { io } from 'socket.io-client';
import { useEffect } from 'react';

/** Calls `onUpdate` whenever the server pushes a dashboard update. */
export function useLiveUpdates(onUpdate) {
  useEffect(() => {
    const socket = io({ auth: { token: localStorage.getItem('accessToken') } });
    socket.on('dashboard:update', onUpdate);
    return () => socket.disconnect();
  }, [onUpdate]);
}
