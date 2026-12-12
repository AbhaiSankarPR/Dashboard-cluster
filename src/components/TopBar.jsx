import React, { useState, useEffect } from 'react';
import { Bluetooth, BluetoothOff } from 'lucide-react';

export default function TopBar({ bleConnected, deviceName, isConnecting, onToggleBluetooth }) {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="relative z-10 flex items-center justify-between pb-3 border-b border-slate-800/80">
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold tracking-[0.28em] text-slate-100 uppercase">
          VISTEON
        </span>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggleBluetooth}
          disabled={isConnecting}
          title={bleConnected ? 'Click to disconnect Bluetooth' : 'Click to connect Bluetooth device'}
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
            bleConnected
              ? 'text-[#7FB0FF] bg-[#4C8BF5]/10 hover:bg-[#4C8BF5]/20 border border-[#4C8BF5]/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
          }`}
        >
          {bleConnected ? (
            <>
              <Bluetooth className="w-3.5 h-3.5 text-[#4C8BF5]" />
              <span>{deviceName || 'Connected'}</span>
            </>
          ) : (
            <>
              <BluetoothOff className="w-3.5 h-3.5 text-slate-500" />
              <span>{isConnecting ? 'Connecting...' : 'Not Connected'}</span>
            </>
          )}
        </button>

        <span className="text-base font-semibold tabular-nums tracking-wide text-slate-100">
          {timeStr}
        </span>
      </div>
    </header>
  );
}