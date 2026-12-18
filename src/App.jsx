import React from 'react';
import { useClusterTelemetry } from './hooks/useClusterTelemetry';
import { useWebBluetooth } from './hooks/useWebBluetooth';
import TopBar from './components/TopBar';
import AlertStrip from './components/AlertStrip';
import NavigationCard from './components/NavigationCard';
import SpeedCard from './components/SpeedCard';
import TelemetryCards from './components/TelemetryCards';

const VALID_DIRECTIONS = new Set(['LEFT', 'RIGHT', 'STRAIGHT', 'UTURN', 'ARRIVED']);

export default function App() {
  const { data, odometerKm, updateNavigation } = useClusterTelemetry('ws://localhost:8765');
  const webBle = useWebBluetooth({
    onNavigationData: updateNavigation,
    fuelPercent: data.telemetry.fuelPercent,
    batteryVoltage: data.telemetry.batteryVoltage,
    speedKmh: data.telemetry.speedKmh,
  });

  const bleConnected = webBle.bleConnected || data.system?.bleConnected;
  const deviceName = webBle.bleConnected
    ? webBle.deviceName
    : data.system?.deviceName;

  const handleToggleBluetooth = () => {
    if (webBle.bleConnected) {
      webBle.disconnect();
    } else {
      webBle.connect();
    }
  };

  const normalizedDirection =
    typeof data.navigation?.direction === 'string'
      ? data.navigation.direction.trim().toUpperCase()
      : '';

  const showNavigation = Boolean(
    bleConnected &&
      data.navigation?.active &&
      VALID_DIRECTIONS.has(normalizedDirection)
  );

  return (
    <div className="w-screen h-screen bg-[#05070a] flex items-center justify-center">
      <div className="w-[800px] h-[480px] bg-gradient-to-b from-[#0f141d] via-[#0b0f17] to-[#080b11] border border-slate-800/90 shadow-[0_0_60px_rgba(0,0,0,0.9)] flex flex-col justify-between p-4 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-32 bg-[#4C8BF5]/10 blur-3xl rounded-full" />

        <TopBar
          bleConnected={bleConnected}
          deviceName={deviceName}
          isConnecting={webBle.isConnecting}
          onToggleBluetooth={handleToggleBluetooth}
        />

        <AlertStrip
  fuelPercent={data.telemetry.fuelPercent}
  batteryVoltage={data.telemetry.batteryVoltage}
/>

        {showNavigation ? (
          /* Active Navigation Layout: Navigation + Speed on left, Fuel on right */
          <main className="relative z-10 flex-1 pt-3.5 grid grid-cols-12 gap-3.5 min-h-0">
            <div className="col-span-9 h-full min-h-0 flex flex-col gap-3.5">
              <div className="flex-1 min-h-0">
                <NavigationCard
                  navigation={data.navigation}
                  bleConnected={bleConnected}
                />
              </div>
              <SpeedCard speedKmh={data.telemetry.speedKmh} odometerKm={odometerKm} />
            </div>

            <div className="col-span-3 h-full min-h-0">
              <TelemetryCards
                fuelPercent={data.telemetry.fuelPercent}
                batteryVoltage={data.telemetry.batteryVoltage}
              />
            </div>
          </main>
        ) : (
          /* Navigation Hidden: Speed and Fuel expand to fill the screen */
          <main className="relative z-10 flex-1 pt-3.5 grid grid-cols-12 gap-3.5 min-h-0">
            <div className="col-span-8 h-full min-h-0">
              <SpeedCard speedKmh={data.telemetry.speedKmh} odometerKm={odometerKm} expanded />
            </div>

            <div className="col-span-4 h-full min-h-0">
              <TelemetryCards fuelPercent={data.telemetry.fuelPercent}
              batteryVoltage={data.telemetry.batteryVoltage} />
            </div>
          </main>
        )}
      </div>
    </div>
  );
}