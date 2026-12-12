import React from 'react';
import { AlertTriangle, Fuel, BatteryWarning } from 'lucide-react';

export default function AlertStrip({ fuelPercent, batteryVoltage }) {
  const hasValidFuel =
    typeof fuelPercent === 'number' && !Number.isNaN(fuelPercent);
  const hasValidVoltage =
    typeof batteryVoltage === 'number' && !Number.isNaN(batteryVoltage);

  const alerts = [];

  if (hasValidFuel && fuelPercent <= 15) {
    alerts.push({
      id: 'fuel',
      label: `Low Fuel ${Math.round(fuelPercent)}%`,
      Icon: Fuel,
    });
  }

  if (hasValidVoltage && batteryVoltage < 11.8) {
    alerts.push({
      id: 'battery',
      label: `Low Voltage ${batteryVoltage.toFixed(1)}V`,
      Icon: BatteryWarning,
    });
  }

  if (alerts.length === 0) return null;

  return (
    <div
      role="alert"
      className="relative z-10 mt-2 mb-0.5 px-3 py-1.5 rounded-xl text-red-100 shadow-[0_0_20px_rgba(239,68,68,0.18)] flex items-center gap-2"
    >
      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />

      <div className="flex items-center gap-1.5 overflow-x-auto">
        {alerts.map(({ id, label, Icon }) => (
          <span
            key={id}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold tracking-wider uppercase tabular-nums border bg-red-500/20 border-red-400/35 text-red-200 shrink-0"
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}