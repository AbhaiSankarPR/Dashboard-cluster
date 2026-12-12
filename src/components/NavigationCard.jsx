import React from 'react';
import {
  CornerUpLeft,
  CornerUpRight,
  ArrowUp,
  RotateCcw,
  Flag,
  Navigation,
} from 'lucide-react';

const TURN_MAP = {
  LEFT: { Icon: CornerUpLeft, label: 'Turn left' },
  RIGHT: { Icon: CornerUpRight, label: 'Turn right' },
  STRAIGHT: { Icon: ArrowUp, label: 'Continue straight' },
  UTURN: { Icon: RotateCcw, label: 'Make a U-turn' },
  ARRIVED: { Icon: Flag, label: 'Destination reached' },
};

export default function NavigationCard({ navigation, bleConnected }) {
  const { active, direction, distanceMeters, roadName } = navigation || {};
  const normalizedDirection =
    typeof direction === 'string' ? direction.trim().toUpperCase() : '';
  const turnConfig = TURN_MAP[normalizedDirection];

  // Show turn guidance ONLY when BLE is connected AND a recognized direction is shared
  const showNavigation = Boolean(bleConnected && active && turnConfig);

  const TurnIcon = turnConfig?.Icon;
  const formattedDistance =
    typeof distanceMeters === 'number'
      ? distanceMeters >= 1000
        ? `${(distanceMeters / 1000).toFixed(1)} km`
        : `${distanceMeters} m`
      : '';

  return (
    <section className="h-full rounded-2xl bg-gradient-to-br from-[#161e2b] to-[#111722] border border-slate-800/90 p-5 flex flex-col justify-between relative overflow-hidden">
      <div className="pointer-events-none absolute -left-10 -bottom-10 w-44 h-44 bg-[#4C8BF5]/10 rounded-full blur-2xl" />

      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Navigation
        </span>
        <span
          className={`text-[11px] font-medium ${
            showNavigation ? 'text-[#6EA5FF]' : 'text-slate-500'
          }`}
        >
          {showNavigation ? 'ACTIVE ROUTE' : 'STANDBY'}
        </span>
      </div>

      {showNavigation ? (
        <>
          <div className="my-auto flex items-center gap-5">
            <div className="w-24 h-24 rounded-2xl bg-[#4C8BF5]/12 border border-[#4C8BF5]/35 shadow-[inset_0_0_24px_rgba(76,139,245,0.18)] flex items-center justify-center shrink-0">
              <TurnIcon className="w-14 h-14 text-[#5B9BFF]" strokeWidth={2.5} />
            </div>

            <div className="min-w-0 flex-1">
              {formattedDistance && (
                <div className="text-5xl font-bold leading-none tracking-tight text-white tabular-nums">
                  {formattedDistance}
                </div>
              )}
              <div className="text-lg font-semibold text-[#6EA5FF] mt-2">
                {turnConfig.label}
              </div>
              {roadName && (
                <div className="text-sm font-medium text-slate-300 truncate mt-1">
                  {roadName}
                </div>
              )}
            </div>
          </div>

          <div className="h-1.5 w-full bg-slate-800/90 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#3B82F6] to-[#60A5FA] rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(
                  12,
                  Math.min(100, 100 - (distanceMeters ?? 0) / 5)
                )}%`,
              }}
            />
          </div>
        </>
      ) : (
        <div className="my-auto flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-center mb-2.5">
            <Navigation className="w-7 h-7 text-slate-400" />
          </div>
          <div className="text-sm font-medium text-slate-400">
            {!bleConnected
              ? 'Bluetooth disconnected'
              : 'No direction shared'}
          </div>
        </div>
      )}
    </section>
  );
}