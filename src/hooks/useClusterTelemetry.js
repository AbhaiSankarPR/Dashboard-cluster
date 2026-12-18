import { useState, useEffect, useRef, useCallback } from 'react';

const DEFAULT_TELEMETRY = {
  navigation: {
    active: true,
    direction: 'LEFT', // LEFT | RIGHT | STRAIGHT | UTURN | ARRIVED
    distanceMeters: 200,
    roadName: 'Technopark Road',
  },
  telemetry: {
    speedKmh: 68,
    fuelPercent: 40,
    batteryVoltage: 13.6,
  },
  system: {
    bleConnected: false,
    deviceName: 'Connected',
  },
};

export function useClusterTelemetry(wsUrl = 'ws://localhost:8765') {
  const [data, setData] = useState(DEFAULT_TELEMETRY);
  const [odometerKm, setOdometerKm] = useState(0);
  const wsRef = useRef(null);
  const speedRef = useRef(DEFAULT_TELEMETRY.telemetry.speedKmh);

  useEffect(() => {
    speedRef.current = Number(data.telemetry?.speedKmh) || 0;
  }, [data.telemetry?.speedKmh]);

  useEffect(() => {
    let lastTime = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const dtHours = (now - lastTime) / 3600000;
      lastTime = now;
      if (speedRef.current > 0) {
        setOdometerKm((prev) => prev + speedRef.current * dtHours);
      }
    }, 500);
    return () => clearInterval(timer);
  }, []);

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

  return { data, odometerKm, updateNavigation };
}