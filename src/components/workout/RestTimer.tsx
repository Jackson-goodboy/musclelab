import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';

function playCompletionBeep(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore audio context restriction errors
  }
}

export const RestTimer: React.FC = () => {
  const [totalSeconds, setTotalSeconds] = useState(90);
  const [remaining, setRemaining] = useState(90);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playCompletionBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running]);

  const selectPreset = (sec: number) => {
    setTotalSeconds(sec);
    setRemaining(sec);
    setRunning(true);
  };

  const adjustTime = (delta: number) => {
    setRemaining((prev) => {
      const next = Math.max(0, prev + delta);
      if (next > totalSeconds) setTotalSeconds(next);
      return next;
    });
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const pct = totalSeconds > 0 ? Math.min(100, (remaining / totalSeconds) * 100) : 0;

  return (
    <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Timer className="h-4 w-4 text-[#C8F542]" />
          <span className="text-xs font-semibold text-[#939EAE]">组间休息倒计时</span>
          <span
            className={`tabular-nums text-xl font-bold ${
              remaining === 0 ? 'text-[#4ADE80]' : 'text-[#F3F5F8]'
            }`}
          >
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[60, 90, 120, 180].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => selectPreset(sec)}
              className={`tabular-nums rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                totalSeconds === sec && running
                  ? 'border-[#C8F542] bg-[#1D2614] text-[#C8F542]'
                  : 'border-[#232A35] bg-[#090B0E] text-[#939EAE] hover:text-[#F3F5F8]'
              }`}
            >
              {sec}s
            </button>
          ))}
          <button
            type="button"
            onClick={() => adjustTime(-15)}
            className="tabular-nums rounded-md border border-[#232A35] bg-[#090B0E] px-2 py-1 text-xs text-[#939EAE] hover:text-[#F3F5F8]"
          >
            -15s
          </button>
          <button
            type="button"
            onClick={() => adjustTime(15)}
            className="tabular-nums rounded-md border border-[#232A35] bg-[#090B0E] px-2 py-1 text-xs text-[#939EAE] hover:text-[#F3F5F8]"
          >
            +15s
          </button>
          <button
            type="button"
            onClick={() => {
              if (remaining === 0) setRemaining(totalSeconds);
              setRunning((r) => !r);
            }}
            aria-label={running ? '暂停' : '开始'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#C8F542] text-[#090B0E] hover:opacity-90"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setRemaining(totalSeconds);
            }}
            aria-label="重置倒计时"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#232A35] bg-[#090B0E] text-[#939EAE] hover:text-[#F3F5F8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1C222C]">
        <div
          className="h-full rounded-full bg-[#C8F542] transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
