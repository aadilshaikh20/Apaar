import { io } from 'socket.io-client';
import { useEffect } from 'react';
import { API_URL } from './api';

/** Calls `onUpdate` whenever the server pushes a dashboard update. */
export function useLiveUpdates(onUpdate) {
  useEffect(() => {
    const socket = io(API_URL || window.location.origin, { auth: { token: localStorage.getItem('accessToken') } });
    socket.on('dashboard:update', onUpdate);
    return () => socket.disconnect();
  }, [onUpdate]);
}
