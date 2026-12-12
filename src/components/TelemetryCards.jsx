import React from 'react';
import { Fuel, BatteryCharging } from 'lucide-react';

export default function TelemetryCards({ fuelPercent, batteryVoltage = 12.6 }) {
  const isLowFuel = fuelPercent <= 15;
  const isLowBattery = batteryVoltage < 11.8;

  const totalSegments = 10;
  const activeSegments = Math.round((fuelPercent / 100) * totalSegments);

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 rounded-2xl bg-gradient-to-br from-[#161e2b] to-[#111722] border border-slate-800/90 px-3.5 py-3.5 flex flex-col items-center justify-between min-w-0">
        {/* Top: Fuel Icon + Label */}
        <div className="flex flex-col items-center text-center gap-1">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center bg-slate-900/70 border border-slate-800 ${
              isLowFuel ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            <Fuel className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Fuel
            </div>
            <div
              className={`text-[10px] font-medium ${
                isLowFuel ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {isLowFuel ? 'Low Reserve' : 'Normal'}
            </div>
          </div>
        </div>

        {/* Middle: Vertical 10-Segment Fuel Bar (bottom-to-top) */}
        <div className="flex-1 w-full max-w-[64px] my-2.5 flex flex-col-reverse gap-1">
          {Array.from({ length: totalSegments }).map((_, idx) => {
            const filled = idx < activeSegments;
            return (
              <div
                key={idx}
                className={`flex-1 w-full rounded-[3px] transition-colors ${
                  filled
                    ? isLowFuel
                      ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.45)]'
                      : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.3)]'
                    : 'bg-slate-800/90'
                }`}
              />
            );
          })}
        </div>

        {/* Bottom: Fuel % + Battery Voltage */}
        {/* Bottom: Fuel % + Automotive Voltage Meter */}
        <div className="w-full flex flex-col items-center gap-2">
          <div className="text-3xl font-extrabold tracking-tight text-white tabular-nums leading-none">
            {fuelPercent}
            <span className="text-sm font-semibold text-slate-400 ml-0.5">%</span>
          </div>

          <div className="w-full pt-2 border-t border-slate-800/90 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1 text-slate-400">
                <BatteryCharging
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isLowBattery ? 'text-red-400' : 'text-[#5B9BFF]'
                  }`}
                />
                <span>{batteryVoltage >= 13.2 ? 'ALT' : 'BAT'}</span>
              </span>

              <span
                className={`tabular-nums text-xs font-extrabold ${
                  isLowBattery ? 'text-red-400' : 'text-white'
                }`}
              >
                {batteryVoltage.toFixed(1)}V
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#090d14] border border-slate-800/90 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isLowBattery
                    ? 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.5)]'
                    : 'bg-[#4C8BF5] shadow-[0_0_6px_rgba(76,139,245,0.4)]'
                }`}
                style={{
                  width: `${Math.max(
                    8,
                    Math.min(100, ((batteryVoltage - 10.5) / 4.0) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}