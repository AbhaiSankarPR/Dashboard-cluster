import React from 'react';
import { X } from 'lucide-react';

export default function SimulatorDrawer({ open, onClose, data, setData }) {
  if (!open) return null;

  const updateNav = (patch) =>
    setData((prev) => ({
      ...prev,
      navigation: { ...prev.navigation, ...patch },
    }));

  const updateTelemetry = (patch) =>
    setData((prev) => ({
      ...prev,
      telemetry: { ...prev.telemetry, ...patch },
    }));

  const updateSystem = (patch) =>
    setData((prev) => ({
      ...prev,
      system: { ...prev.system, ...patch },
    }));

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex justify-end">
      <div className="w-72 h-full bg-[#11161d] border-l border-slate-700 p-4 flex flex-col gap-4 overflow-y-auto text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="font-bold text-slate-100 uppercase tracking-wider">
            Cluster Simulator
          </span>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BLE Toggle */}
        <div className="space-y-1.5">
          <label className="text-slate-400 font-medium">Bluetooth Link</label>
          <button
            onClick={() => updateSystem({ bleConnected: !data.system.bleConnected })}
            className={`w-full py-1.5 rounded-lg font-semibold ${
              data.system.bleConnected
                ? 'bg-[#4C8BF5] text-white'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {data.system.bleConnected ? 'Connected (Click to Disconnect)' : 'Disconnected (Click to Connect)'}
          </button>
        </div>

        {/* Navigation Controls */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="flex items-center justify-between">
            <label className="text-slate-400 font-medium">Navigation Active</label>
            <input
              type="checkbox"
              checked={data.navigation.active}
              onChange={(e) => updateNav({ active: e.target.checked })}
            />
          </div>

          <div className="grid grid-cols-3 gap-1">
            {['LEFT', 'STRAIGHT', 'RIGHT', 'UTURN', 'ARRIVED'].map((dir) => (
              <button
                key={dir}
                onClick={() => updateNav({ direction: dir, active: true })}
                className={`py-1 rounded font-medium ${
                  data.navigation.direction === dir
                    ? 'bg-[#4C8BF5] text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {dir}
              </button>
            ))}
          </div>

          <div>
            <label className="text-slate-400">
              Distance: {data.navigation.distanceMeters} m
            </label>
            <input
              type="range"
              min="10"
              max="1000"
              step="10"
              value={data.navigation.distanceMeters}
              onChange={(e) => updateNav({ distanceMeters: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <label className="text-slate-400">Road Name</label>
            <input
              type="text"
              value={data.navigation.roadName}
              onChange={(e) => updateNav({ roadName: e.target.value })}
              className="w-full mt-1 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white"
            />
          </div>
        </div>

        {/* Sensor Sliders */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div>
            <label className="text-slate-400">
              Fuel Level: {data.telemetry.fuelPercent}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={data.telemetry.fuelPercent}
              onChange={(e) => updateTelemetry({ fuelPercent: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <label className="text-slate-400">
              Battery Voltage: {data.telemetry.batteryVoltage.toFixed(1)} V
            </label>
            <input
              type="range"
              min="10.5"
              max="14.5"
              step="0.1"
              value={data.telemetry.batteryVoltage}
              onChange={(e) => updateTelemetry({ batteryVoltage: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}