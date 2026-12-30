import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import type { ActivityArea } from '../types';
import {
  angleToActivityIndex,
  getActivityAngle,
  pointerToClockAngle,
  shortestRotationAngle,
  stepActivityIndex,
} from '../utils/dialMath';

interface RotaryActivityDialProps {
  activities: ActivityArea[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onEnterArea: (area: ActivityArea) => void;
}

export const RotaryActivityDial: React.FC<RotaryActivityDialProps> = ({
  activities,
  selectedIndex,
  onSelectIndex,
  onEnterArea,
}) => {
  const dialRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [continuousAngle, setContinuousAngle] = useState(() =>
    getActivityAngle(selectedIndex, activities.length)
  );

  const selectedArea = activities[selectedIndex] ?? activities[0];

  useEffect(() => {
    if (isDragging) return;
    const target = getActivityAngle(selectedIndex, activities.length);
    setContinuousAngle((prev) => shortestRotationAngle(prev, target));
  }, [selectedIndex, activities.length, isDragging]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = dialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < rect.width * 0.18) return;

    const clockAngle = pointerToClockAngle(dx, dy);
    setContinuousAngle((prev) => shortestRotationAngle(prev, clockAngle));
    const snappedIdx = angleToActivityIndex(clockAngle, activities.length);
    if (snappedIdx !== selectedIndex) {
      onSelectIndex(snappedIdx);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const snappedTarget = getActivityAngle(selectedIndex, activities.length);
    setContinuousAngle((prev) => shortestRotationAngle(prev, snappedTarget));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      onSelectIndex(stepActivityIndex(selectedIndex, 1, activities.length));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      onSelectIndex(stepActivityIndex(selectedIndex, -1, activities.length));
    } else if (e.key === 'Enter' || e.key === ' ') {
      const target = e.target as HTMLElement;
      if (target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (selectedArea) onEnterArea(selectedArea);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 6 && Math.abs(e.deltaX) < 6) return;
    const dir = e.deltaY + e.deltaX > 0 ? 1 : -1;
    onSelectIndex(stepActivityIndex(selectedIndex, dir, activities.length));
  };

  const ticks = Array.from({ length: 48 }, (_, i) => {
    const angle = (i * 360) / 48;
    const isMajor = i % 4 === 0;
    return { angle, isMajor };
  });

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className="relative flex w-full max-w-[356px] items-center justify-center py-12 sm:max-w-[430px] sm:py-14"
        onKeyDown={handleKeyDown}
        onWheel={handleWheel}
      >
        {/* Radial activity buttons around the sand & sage tuning dial */}
        {activities.map((area, index) => {
          const angleDeg = getActivityAngle(index, activities.length);
          const rad = ((angleDeg - 90) * Math.PI) / 180;
          const radiusPercent = 47.5;
          const x = 50 + radiusPercent * Math.cos(rad);
          const y = 50 + radiusPercent * Math.sin(rad);
          const isSelected = index === selectedIndex;

          return (
            <button
              key={area.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectIndex(index)}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute z-20 max-w-[128px] truncate rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59] sm:max-w-[152px] sm:px-3.5 sm:py-2 sm:text-sm ${
                isSelected
                  ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26] shadow-sm'
                  : 'border-[#d5cdbd] bg-[#faf7f0]/95 text-[#3e4f43] hover:border-[#7da688] hover:text-[#1d2921]'
              }`}
            >
              {area.name}
            </button>
          );
        })}

        {/* Circular Analog Tuning Dial Housing (Light Sand & Soft Green) */}
        <div
          ref={dialRef}
          role="slider"
          tabIndex={0}
          aria-label="Seletor giratório de atividades"
          aria-valuemin={1}
          aria-valuemax={activities.length}
          aria-valuenow={selectedIndex + 1}
          aria-valuetext={selectedArea?.name ?? ''}
          data-testid="rotary-dial"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative flex h-[244px] w-[244px] touch-none select-none items-center justify-center rounded-full border-2 border-[#c6d4c7] bg-[#efe9dc] shadow-[0_12px_32px_rgba(45,64,50,0.12)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4a7c59] sm:h-[286px] sm:w-[286px]"
          style={{
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
        >
          {/* Concentric Analog Scale SVG */}
          <svg
            viewBox="0 0 300 300"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Outer warm linen/sand plate */}
            <circle
              cx="150"
              cy="150"
              r="142"
              fill="#f6f1e6"
              stroke="#b8cbb9"
              strokeWidth="2.5"
            />
            {/* Soft botanical sage outer frequency band */}
            <circle
              cx="150"
              cy="150"
              r="128"
              fill="none"
              stroke="#6b9676"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />
            {/* Subtle warm sand-ochre inner scale band */}
            <circle
              cx="150"
              cy="150"
              r="106"
              fill="none"
              stroke="#a89468"
              strokeWidth="1.25"
              strokeOpacity="0.55"
            />
            {/* Soft sage recessed center well */}
            <circle
              cx="150"
              cy="150"
              r="84"
              fill="#e4ede5"
              stroke="#bfd2c1"
              strokeWidth="1.5"
            />

            {/* 48 radial tuning graduations */}
            {ticks.map((tick, idx) => {
              const rad = ((tick.angle - 90) * Math.PI) / 180;
              const rOuter = 136;
              const rInner = tick.isMajor ? 120 : 128;
              const x1 = 150 + rOuter * Math.cos(rad);
              const y1 = 150 + rOuter * Math.sin(rad);
              const x2 = 150 + rInner * Math.cos(rad);
              const y2 = 150 + rInner * Math.sin(rad);
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={tick.isMajor ? '#4a7c59' : '#96a699'}
                  strokeWidth={tick.isMajor ? 2 : 1}
                  strokeOpacity={tick.isMajor ? 0.8 : 0.6}
                />
              );
            })}

            {/* Activity notch markers */}
            {activities.map((area, index) => {
              const angle = getActivityAngle(index, activities.length);
              const rad = ((angle - 90) * Math.PI) / 180;
              const cx = 150 + 114 * Math.cos(rad);
              const cy = 150 + 114 * Math.sin(rad);
              const active = index === selectedIndex;
              return (
                <circle
                  key={area.id}
                  cx={cx}
                  cy={cy}
                  r={active ? 6 : 3.5}
                  fill={active ? '#4a7c59' : '#a7b5a9'}
                />
              );
            })}
          </svg>

          {/* Rotating Indicator Needle */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              isDragging ? '' : 'transition-transform duration-300 ease-out'
            }`}
            style={{
              transform: `rotate(${continuousAngle}deg)`,
            }}
          >
            <div className="absolute left-1/2 top-[11px] -translate-x-1/2 flex flex-col items-center">
              <div className="h-0 w-0 border-x-[7px] border-b-[14px] border-x-transparent border-b-[#3d6b4b]" />
              <div className="h-[34px] w-[3px] rounded-full bg-[#3d6b4b]" />
            </div>
          </div>

          {/* Central Tactile Button: ENTRE */}
          <button
            type="button"
            onClick={() => {
              if (selectedArea) onEnterArea(selectedArea);
            }}
            aria-label={`ENTRE em ${selectedArea?.name ?? 'atividade'}`}
            data-testid="dial-enter-button"
            className="relative z-10 flex h-[108px] w-[108px] flex-col items-center justify-center rounded-full border-4 border-[#bfd6c3] bg-[#4a7c59] text-[#faf7f0] shadow-[0_6px_20px_rgba(45,74,54,0.28)] transition-transform hover:scale-[1.03] hover:bg-[#3d6a4b] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2d5238] sm:h-[124px] sm:w-[124px]"
          >
            <span className="text-lg font-extrabold tracking-widest sm:text-xl">
              ENTRE
            </span>
          </button>
        </div>
      </div>

      {/* Tactile step buttons */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            onSelectIndex(stepActivityIndex(selectedIndex, -1, activities.length))
          }
          aria-label="Girar seletor para atividade anterior"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#d4ccb9] bg-[#faf7f0] px-4 py-2 text-sm font-medium text-[#2c3b30] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] hover:text-[#1d3a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Girar</span>
        </button>

        <span className="min-w-[116px] text-center text-sm font-bold text-[#2f5d3e]">
          {selectedArea?.name}
        </span>

        <button
          type="button"
          onClick={() =>
            onSelectIndex(stepActivityIndex(selectedIndex, 1, activities.length))
          }
          aria-label="Girar seletor para próxima atividade"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#d4ccb9] bg-[#faf7f0] px-4 py-2 text-sm font-medium text-[#2c3b30] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] hover:text-[#1d3a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59]"
        >
          <span>Girar</span>
          <RotateCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
