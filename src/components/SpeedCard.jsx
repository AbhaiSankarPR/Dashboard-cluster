import React from 'react';
import { Gauge } from 'lucide-react';

export default function SpeedCard({ speedKmh = 0, odometerKm = 0, expanded = false }) {
  const formattedOdometer = Number(odometerKm).toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  if (expanded) {
    return (
      <section className="h-full rounded-2xl bg-gradient-to-br from-[#161e2b] to-[#111722] border border-slate-800/90 p-6 flex flex-col justify-between relative overflow-hidden">
        <div className="pointer-events-none absolute -left-10 -bottom-10 w-48 h-48 bg-[#4C8BF5]/10 rounded-full blur-2xl" />

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl text-[#5B9BFF] flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
          <span className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">
            Speed
          </span>
        </div>

        <div className="my-auto flex items-center justify-center tabular-nums">
          <span className="text-9xl font-extrabold leading-none tracking-tight text-white">
            {Math.round(speedKmh)}
          </span>
          <span className="text-lg font-semibold uppercase tracking-widest text-[#6EA5FF] ml-2 mt-23">
            km/h
          </span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
          <span className="font-semibold uppercase tracking-[0.14em] text-slate-400">
            Odometer
          </span>
          <div className="tabular-nums">
            <span className="text-3xl font-bold text-slate-200">{formattedOdometer}</span>
            <span className="text-slate-500 font-semibold ml-1">km</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#161e2b] to-[#111722] border border-slate-800/90 px-5 py-2.5 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl text-[#5B9BFF] flex items-center justify-center shrink-0">
          <Gauge className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Speed
          </span>
          <span className="text-xs font-medium text-slate-400 tabular-nums">
            ODO: <span className="text-slate-300 font-semibold">{formattedOdometer}</span> km
          </span>
        </div>
      </div>

      <div className="flex items-baseline gap-1.5 tabular-nums">
        <span className="text-4xl font-extrabold tracking-tight text-white">
          {Math.round(speedKmh)}
        </span>
        <span className="text-sm font-semibold text-[#6EA5FF]">km/h</span>
      </div>
    </section>
  );
}