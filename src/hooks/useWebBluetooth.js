import { useState, useRef, useCallback, useEffect } from 'react';

// Custom Visteon Cluster GATT Service & Characteristics UUIDs
export const CLUSTER_SERVICE_UUID = '12345678-1234-5678-1234-56789abcdef0';
export const NAVIGATION_CHAR_UUID = '12345678-1234-5678-1234-56789abcdef1'; // Phone -> Cluster (Notify/Read)
export const TELEMETRY_CHAR_UUID = '12345678-1234-5678-1234-56789abcdef2';  // Cluster -> Phone (Write)

export function useWebBluetooth({ onNavigationData, fuelPercent, batteryVoltage, speedKmh = 0 }) {
  const [bleConnected, setBleConnected] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [bleError, setBleError] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const deviceRef = useRef(null);
  const telemetryCharRef = useRef(null);
  const navCharRef = useRef(null);
  const onNavRef = useRef(onNavigationData);
  const fuelRef = useRef(fuelPercent);
  const batteryRef = useRef(batteryVoltage);
  const speedRef = useRef(speedKmh);
  const isWritingRef = useRef(false);
  const pendingTelemetryRef = useRef(null);

  useEffect(() => {
    onNavRef.current = onNavigationData;
  }, [onNavigationData]);

  useEffect(() => {
    fuelRef.current = fuelPercent;
    batteryRef.current = batteryVoltage;
    speedRef.current = speedKmh;
  }, [fuelPercent, batteryVoltage, speedKmh]);

  const handleNavNotification = useCallback((event) => {
    try {
      const value = event.target.value;
      const decoder = new TextDecoder('utf-8');
      const rawText = decoder.decode(value).trim();
      if (!rawText) return;

      let parsed;
      if (rawText.startsWith('{')) {
        parsed = JSON.parse(rawText);
      } else {
        // Support plain text direction strings (e.g. "LEFT", "RIGHT") for easy testing
        parsed = { active: true, direction: rawText.toUpperCase() };
      }

      if (onNavRef.current) {
        onNavRef.current(parsed);
      }
    } catch (err) {
      console.error('Failed to parse BLE navigation payload:', err);
    }
  }, []);

  // Send battery, fuel, and speed telemetry to the connected phone with a write queue
  const sendTelemetryToPhone = useCallback(async (fuel, battery, speed = speedRef.current) => {
    const char = telemetryCharRef.current;
    if (!char || !deviceRef.current?.gatt?.connected) return;

    if (isWritingRef.current) {
      pendingTelemetryRef.current = { fuel, battery, speed };
      return;
    }

    isWritingRef.current = true;
    try {
      const payload = JSON.stringify({
        fuelPercent: fuel,
        batteryVoltage: battery,
        speedKmh: speed,
      });
      const encoder = new TextEncoder();
      const data = encoder.encode(payload);

      if (char.properties.writeWithoutResponse) {
        await char.writeValueWithoutResponse(data);
      } else if (char.properties.write) {
        await char.writeValue(data);
      }
    } catch (err) {
      console.warn('Failed to send telemetry to phone:', err);
    } finally {
      isWritingRef.current = false;
      if (pendingTelemetryRef.current) {
        const next = pendingTelemetryRef.current;
        pendingTelemetryRef.current = null;
        sendTelemetryToPhone(next.fuel, next.battery, next.speed);
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    if (navCharRef.current) {
      navCharRef.current.removeEventListener('characteristicvaluechanged', handleNavNotification);
      navCharRef.current = null;
    }
    telemetryCharRef.current = null;
    pendingTelemetryRef.current = null;
    isWritingRef.current = false;

    if (deviceRef.current?.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
    deviceRef.current = null;
    setBleConnected(false);
    setDeviceName('');
    setBleError(null);
  }, [handleNavNotification]);

  const connect = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.bluetooth) {
      setBleError('Web Bluetooth is not supported in this browser');
      return;
    }

    setIsConnecting(true);
    setBleError(null);

    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [
          { services: [CLUSTER_SERVICE_UUID] },
          { namePrefix: 'Visteon' },
        ],
        optionalServices: [CLUSTER_SERVICE_UUID],
      });

      deviceRef.current = device;

      const onDisconnected = () => {
        setBleConnected(false);
        setDeviceName('');
        telemetryCharRef.current = null;
        navCharRef.current = null;
        pendingTelemetryRef.current = null;
        isWritingRef.current = false;
      };

      device.addEventListener('gattserverdisconnected', onDisconnected, { once: true });

      const server = await device.gatt.connect();
      setBleConnected(true);
      setDeviceName(device.name || 'Bluetooth Device');

      try {
        const service = await server.getPrimaryService(CLUSTER_SERVICE_UUID);

        // Subscribe to direction/navigation updates from the phone
        try {
          const navChar = await service.getCharacteristic(NAVIGATION_CHAR_UUID);
          navCharRef.current = navChar;
          await navChar.startNotifications();
          navChar.addEventListener('characteristicvaluechanged', handleNavNotification);

          // Read initial navigation value if supported
          if (navChar.properties.read) {
            const initialVal = await navChar.readValue();
            handleNavNotification({ target: { value: initialVal } });
          }
        } catch (navErr) {
          console.warn('Navigation characteristic unavailable:', navErr);
        }

        // Get telemetry characteristic to send battery & fuel to the phone
        try {
          const telChar = await service.getCharacteristic(TELEMETRY_CHAR_UUID);
          telemetryCharRef.current = telChar;
          await sendTelemetryToPhone(fuelRef.current, batteryRef.current, speedRef.current);
        } catch (telErr) {
          console.warn('Telemetry characteristic unavailable:', telErr);
        }
      } catch (serviceErr) {
        // Connected to device, but custom GATT service wasn't found on this peripheral
        console.warn('Cluster GATT service not found on device:', serviceErr);
      }
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        setBleError(err.message || 'Bluetooth connection failed');
      }
    } finally {
      setIsConnecting(false);
    }
  }, [handleNavNotification, sendTelemetryToPhone]);

  useEffect(() => {
    if (bleConnected) {
      sendTelemetryToPhone(fuelPercent, batteryVoltage, speedKmh);
    }
  }, [bleConnected, fuelPercent, batteryVoltage, speedKmh, sendTelemetryToPhone]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    bleConnected,
    deviceName,
    bleError,
    isConnecting,
    connect,
    disconnect,
    sendTelemetryToPhone,
  };
}
