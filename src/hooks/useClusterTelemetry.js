import { useState, useEffect, useRef, useCallback } from 'react';

const DEFAULT_TELEMETRY = {
  navigation: {
    active: true,
    direction: 'LEFT', // LEFT | RIGHT | STRAIGHT | UTURN | ARRIVED
    distanceMeters: 200,
    roadName: 'Technopark Road',
  },
  telemetry: {
    speedKmh: 48,
    fuelPercent: 80,
    batteryVoltage: 12.6,
  },
  system: {
    bleConnected: false ,
    deviceName: 'Connected',
  },
};

export function useClusterTelemetry(wsUrl = 'ws://localhost:8765') {
  const [data, setData] = useState(DEFAULT_TELEMETRY);
  const wsRef = useRef(null);

  useEffect(() => {
    let reconnectTimer;

    const connect = () => {
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const incoming = JSON.parse(event.data);
            setData((prev) => ({
              navigation: { ...prev.navigation, ...(incoming.navigation || {}) },
              telemetry: { ...prev.telemetry, ...(incoming.telemetry || {}) },
              system: { ...prev.system, ...(incoming.system || {}) },
            }));
          } catch (err) {
            console.error('Invalid telemetry JSON:', err);
          }
        };

        ws.onclose = () => {
          reconnectTimer = setTimeout(connect, 3000);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        // Stay on default state until Python WebSocket server starts
      }
    };

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [wsUrl]);

  const updateNavigation = useCallback((incomingNav) => {
    if (!incomingNav || typeof incomingNav !== 'object') return;
    setData((prev) => ({
      ...prev,
      navigation: { ...prev.navigation, ...incomingNav },
    }));
  }, []);

  return { data, updateNavigation };
}