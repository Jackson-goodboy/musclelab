import React, { useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { MUSCLE_MAP } from '../../data/muscles';
import type { BodyView, MuscleVolumeMetric } from '../../types';
import { getVolumeStatusMeta } from '../../utils/volume';

interface MusclePathSpec {
  muscleId: string;
  paths: string[];
}

// Anatomically proportioned Front View (viewBox 0 0 360 720, center x=180)
const FRONT_MUSCLE_PATHS: MusclePathSpec[] = [
  // Shoulders
  {
    muscleId: 'deltoid_lateral',
    paths: [
      'M103,128 C90,132 82,148 80,168 C86,174 94,174 99,165 C102,152 104,139 103,128 Z',
      'M257,128 C270,132 278,148 280,168 C274,174 266,174 261,165 C258,152 256,139 257,128 Z',
    ],
  },
  {
    muscleId: 'deltoid_anterior',
    paths: [
      'M124,126 C113,126 105,130 103,137 C101,150 102,163 108,175 C117,172 124,158 126,142 C127,134 126,129 124,126 Z',
      'M236,126 C247,126 255,130 257,137 C259,150 258,163 252,175 C243,172 236,158 234,142 C233,134 234,129 236,126 Z',
    ],
  },
  // Chest - Clavicular (Upper)
  {
    muscleId: 'pectoralis_clavicular',
    paths: [
      'M178,136 C160,134 140,130 127,131 C126,142 126,150 132,155 C147,156 164,154 178,152 Z',
      'M182,136 C200,134 220,130 233,131 C234,142 234,150 228,155 C213,156 196,154 182,152 Z',
    ],
  },
  // Chest - Sternal (Mid/Lower)
  {
    muscleId: 'pectoralis_sternal',
    paths: [
      'M178,155 C162,157 142,158 128,158 C122,172 124,193 137,204 C152,211 170,208 178,197 Z',
      'M182,155 C198,157 218,158 232,158 C238,172 236,193 223,204 C208,211 190,208 182,197 Z',
    ],
  },
  // Arms - Biceps & Brachialis & Forearm Flexors
  {
    muscleId: 'biceps_brachii',
    paths: [
      'M109,179 C100,192 94,218 92,244 C98,250 108,248 113,234 C117,216 118,194 115,179 Z',
      'M251,179 C260,192 266,218 268,244 C262,250 252,248 247,234 C243,216 242,194 245,179 Z',
    ],
  },
  {
    muscleId: 'brachialis',
    paths: [
      'M90,178 C83,194 79,220 79,244 C84,247 89,246 91,238 C93,218 96,196 99,180 Z',
      'M270,178 C277,194 281,220 281,244 C276,247 271,246 269,238 C267,218 264,196 261,180 Z',
    ],
  },
  {
    muscleId: 'forearm_flexors',
    paths: [
      'M80,253 C73,276 66,312 61,346 C67,351 74,350 78,342 C87,314 96,282 102,255 C95,252 86,251 80,253 Z',
      'M280,253 C287,276 294,312 299,346 C293,351 286,350 282,342 C273,314 264,282 258,255 C265,252 274,251 280,253 Z',
    ],
  },
  // Serratus Anterior
  {
    muscleId: 'serratus_anterior',
    paths: [
      'M126,204 C121,216 121,232 125,244 C132,241 138,233 141,222 C139,213 133,207 126,204 Z',
      'M234,204 C239,216 239,232 235,244 C228,241 222,233 219,222 C221,213 227,207 234,204 Z',
    ],
  },
  // Rectus Abdominis (6-pack blocks)
  {
    muscleId: 'rectus_abdominis',
    paths: [
      'M154,212 L177,212 L177,242 L152,242 Z',
      'M183,212 L206,212 L208,242 L183,242 Z',
      'M152,247 L177,247 L177,279 L153,279 Z',
      'M183,247 L208,247 L207,279 L183,279 Z',
      'M154,284 L177,284 L177,318 L158,318 Z',
      'M183,284 L206,284 L202,318 L183,318 Z',
      'M159,323 L177,323 L177,358 L166,352 Z',
      'M183,323 L201,323 L194,352 L183,358 Z',
    ],
  },
  // Obliques
  {
    muscleId: 'obliques',
    paths: [
      'M126,248 C124,272 126,302 130,326 C138,334 148,334 152,324 C149,296 148,266 148,244 C140,245 132,246 126,248 Z',
      'M234,248 C236,272 234,302 230,326 C222,334 212,334 208,324 C211,296 212,266 212,244 C220,245 228,246 234,248 Z',
    ],
  },
  // Hip Flexors
  {
    muscleId: 'hip_flexors',
    paths: [
      'M128,333 C124,347 125,364 134,378 C144,372 154,363 158,351 C150,342 138,336 128,333 Z',
      'M232,333 C236,347 235,364 226,378 C216,372 206,363 202,351 C210,342 222,336 232,333 Z',
    ],
  },
  // Hip Adductors
  {
    muscleId: 'hip_adductors',
    paths: [
      'M176,378 C166,386 156,412 153,454 C159,462 167,462 172,448 C176,424 177,400 176,378 Z',
      'M184,378 C194,386 204,412 207,454 C201,462 193,462 188,448 C184,424 183,400 184,378 Z',
    ],
  },
  // Quadriceps - Rectus Femoris
  {
    muscleId: 'quadriceps_rectus',
    paths: [
      'M142,380 C134,406 132,456 138,504 C146,508 154,504 156,492 C157,452 156,408 153,380 Z',
      'M218,380 C226,406 228,456 222,504 C214,508 206,504 204,492 C203,452 204,408 207,380 Z',
    ],
  },
  // Quadriceps - Vastus Lateralis & Medialis
  {
    muscleId: 'quadriceps_vastus',
    paths: [
      // Left outer sweep (Vastus Lateralis)
      'M125,374 C112,402 108,452 117,504 C124,510 131,508 134,496 C129,452 130,406 138,378 Z',
      // Left inner teardrop (Vastus Medialis)
      'M159,456 C154,474 152,494 156,512 C164,514 171,504 172,486 C171,470 166,460 159,456 Z',
      // Right outer sweep
      'M235,374 C248,402 252,452 243,504 C236,510 229,508 226,496 C231,452 230,406 222,378 Z',
      // Right inner teardrop
      'M201,456 C206,474 208,494 204,512 C196,514 189,504 188,486 C189,470 194,460 201,456 Z',
    ],
  },
  // Tibialis Anterior
  {
    muscleId: 'tibialis_anterior',
    paths: [
      'M131,546 C123,574 122,616 128,654 C136,658 143,654 146,642 C148,608 148,572 145,546 Z',
      'M229,546 C237,574 238,616 232,654 C224,658 217,654 214,642 C212,608 212,572 215,546 Z',
    ],
  },
];

// Anatomically proportioned Back View (viewBox 0 0 360 720, center x=180)
const BACK_MUSCLE_PATHS: MusclePathSpec[] = [
  // Trapezius Upper
  {
    muscleId: 'trapezius_upper',
    paths: [
      'M178,94 C162,98 140,114 118,125 C124,134 148,138 178,138 Z',
      'M182,94 C198,98 220,114 242,125 C236,134 212,138 182,138 Z',
    ],
  },
  // Trapezius Middle
  {
    muscleId: 'trapezius_middle',
    paths: [
      'M178,141 C156,141 136,142 128,150 C134,162 152,171 178,173 Z',
      'M182,141 C204,141 224,142 232,150 C226,162 208,171 182,173 Z',
    ],
  },
  // Trapezius Lower
  {
    muscleId: 'trapezius_lower',
    paths: [
      'M178,176 C164,177 154,186 156,204 C161,226 170,248 178,262 Z',
      'M182,176 C196,177 206,186 204,204 C199,226 190,248 182,262 Z',
    ],
  },
  // Rhomboids
  {
    muscleId: 'rhomboids',
    paths: [
      'M154,174 C142,176 134,188 136,206 C142,212 150,212 153,202 C154,190 155,181 154,174 Z',
      'M206,174 C218,176 226,188 224,206 C218,212 210,212 207,202 C206,190 205,181 206,174 Z',
    ],
  },
  // Rear Delt
  {
    muscleId: 'deltoid_posterior',
    paths: [
      'M122,130 C104,132 90,144 86,166 C94,174 108,175 120,166 C126,154 126,140 122,130 Z',
      'M238,130 C256,132 270,144 274,166 C266,174 252,175 240,166 C234,154 234,140 238,130 Z',
    ],
  },
  // Teres Major
  {
    muscleId: 'teres_major',
    paths: [
      'M126,169 C117,174 114,186 118,198 C126,200 134,194 137,183 C136,175 132,170 126,169 Z',
      'M234,169 C243,174 246,186 242,198 C234,200 226,194 223,183 C224,175 228,170 234,169 Z',
    ],
  },
  // Latissimus Dorsi
  {
    muscleId: 'latissimus_dorsi',
    paths: [
      'M118,202 C113,228 119,266 132,298 C144,300 156,288 164,264 C156,242 150,224 146,208 C136,206 126,204 118,202 Z',
      'M242,202 C247,228 241,266 228,298 C216,300 204,288 196,264 C204,242 210,224 214,208 C224,206 234,204 242,202 Z',
    ],
  },
  // Erector Spinae
  {
    muscleId: 'erector_spinae',
    paths: [
      'M178,268 C166,272 154,288 150,318 C150,334 162,344 178,344 Z',
      'M182,268 C194,272 206,288 210,318 C210,334 198,344 182,344 Z',
    ],
  },
  // Triceps Long Head
  {
    muscleId: 'triceps_long',
    paths: [
      'M114,178 C108,196 104,220 103,244 C109,248 115,242 118,224 C120,206 119,188 114,178 Z',
      'M246,178 C252,196 256,220 257,244 C251,248 245,242 242,224 C240,206 241,188 246,178 Z',
    ],
  },
  // Triceps Lateral Head
  {
    muscleId: 'triceps_lateral',
    paths: [
      'M98,176 C87,190 82,214 82,238 C88,242 95,238 98,224 C101,206 102,188 98,176 Z',
      'M262,176 C273,190 278,214 278,238 C272,242 265,238 262,224 C259,206 258,188 262,176 Z',
    ],
  },
  // Triceps Medial Head
  {
    muscleId: 'triceps_medial',
    paths: [
      'M86,242 C87,252 94,256 103,254 C105,248 103,242 97,239 C91,238 87,239 86,242 Z',
      'M274,242 C273,252 266,256 257,254 C255,248 257,242 263,239 C269,238 273,239 274,242 Z',
    ],
  },
  // Forearm Extensors
  {
    muscleId: 'forearm_extensors',
    paths: [
      'M80,258 C72,282 66,316 62,348 C68,352 75,350 80,342 C88,314 96,284 101,260 C94,257 86,256 80,258 Z',
      'M280,258 C288,282 294,316 298,348 C292,352 285,350 280,342 C272,314 264,284 259,260 C266,257 274,256 280,258 Z',
    ],
  },
  // Gluteus Medius
  {
    muscleId: 'gluteus_medius',
    paths: [
      'M131,326 C122,338 119,354 123,368 C134,364 146,356 154,344 C146,336 138,330 131,326 Z',
      'M229,326 C238,338 241,354 237,368 C226,364 214,356 206,344 C214,336 222,330 229,326 Z',
    ],
  },
  // Gluteus Maximus
  {
    muscleId: 'gluteus_maximus',
    paths: [
      'M178,348 C158,348 134,358 122,374 C118,396 124,420 144,428 C162,432 174,422 178,408 Z',
      'M182,348 C202,348 226,358 238,374 C242,396 236,420 216,428 C198,432 186,422 182,408 Z',
    ],
  },
  // Hamstrings
  {
    muscleId: 'hamstrings',
    paths: [
      'M124,432 C117,462 119,498 127,528 C142,532 158,528 168,518 C174,492 175,456 170,432 C154,436 138,436 124,432 Z',
      'M236,432 C243,462 241,498 233,528 C218,532 202,528 192,518 C186,492 185,456 190,432 C206,436 222,436 236,432 Z',
    ],
  },
  // Gastrocnemius
  {
    muscleId: 'gastrocnemius',
    paths: [
      'M127,544 C118,568 119,598 131,618 C141,620 151,616 157,604 C162,584 160,560 154,544 Z',
      'M233,544 C242,568 241,598 229,618 C219,620 209,616 203,604 C198,584 200,560 206,544 Z',
    ],
  },
  // Soleus
  {
    muscleId: 'soleus',
    paths: [
      'M126,620 C125,642 128,664 134,678 C141,680 148,676 150,664 C153,646 153,628 151,616 C143,622 134,623 126,620 Z',
      'M234,620 C235,642 232,664 226,678 C219,680 212,676 210,664 C207,646 207,628 209,616 C217,622 226,623 234,620 Z',
    ],
  },
];

interface BodyMapSvgProps {
  view: BodyView;
  selectedMuscleId?: string | null;
  onSelectMuscle?: (muscleId: string) => void;
  mode?: 'anatomy' | 'heatmap' | 'quiz';
  volumeMetrics?: Record<string, MuscleVolumeMetric>;
  highlightOnlyMuscleId?: string | null;
  compact?: boolean;
}

export const BodyMapSvg: React.FC<BodyMapSvgProps> = ({
  view,
  selectedMuscleId,
  onSelectMuscle,
  mode = 'anatomy',
  volumeMetrics,
  highlightOnlyMuscleId,
  compact = false,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; origX: number; origY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const specs = view === 'front' ? FRONT_MUSCLE_PATHS : BACK_MUSCLE_PATHS;

  const handleZoomIn = () => setZoom((z) => Math.min(2.2, Math.round((z + 0.3) * 10) / 10));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Math.round((z - 0.3) * 10) / 10);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const maxOffset = 140 * (zoom - 1);
    setPan({
      x: Math.max(-maxOffset, Math.min(maxOffset, dragRef.current.origX + dx)),
      y: Math.max(-maxOffset * 1.4, Math.min(maxOffset * 1.4, dragRef.current.origY + dy)),
    });
  };

  const onPointerUp = () => {
    dragRef.current.dragging = false;
  };

  const getFillColor = (muscleId: string): string => {
    if (mode === 'quiz') {
      return highlightOnlyMuscleId === muscleId ? '#C8F542' : '#1A202B';
    }

    if (mode === 'heatmap' && volumeMetrics) {
      const metric = volumeMetrics[muscleId];
      if (!metric) return '#252D3B';
      return getVolumeStatusMeta(metric.status).color;
    }

    if (selectedMuscleId === muscleId) return '#C8F542';
    if (hoveredId === muscleId) return '#4B5B73';
    return '#242D3B';
  };

  const getStrokeColor = (muscleId: string): string => {
    if (mode === 'quiz') {
      return highlightOnlyMuscleId === muscleId ? '#F3F5F8' : '#2C3647';
    }
    if (selectedMuscleId === muscleId) return '#F3F5F8';
    if (hoveredId === muscleId) return '#C8F542';
    return '#11151B';
  };

  const hoveredMuscle = hoveredId && mode !== 'quiz' ? MUSCLE_MAP[hoveredId] : null;
  const hoveredMetric = hoveredId && volumeMetrics ? volumeMetrics[hoveredId] : null;

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Zoom controls */}
      {!compact && (
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1 rounded-lg border border-[#232A35] bg-[#11151B]/90 p-1 backdrop-blur">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="缩小"
            className="flex h-7 w-7 items-center justify-center rounded text-[#939EAE] transition-colors hover:bg-[#1E2530] hover:text-[#F3F5F8] disabled:opacity-30"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="tabular-nums px-1 text-xs font-medium text-[#939EAE]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 2.2}
            aria-label="放大"
            className="flex h-7 w-7 items-center justify-center rounded text-[#939EAE] transition-colors hover:bg-[#1E2530] hover:text-[#F3F5F8] disabled:opacity-30"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="重置视图"
              className="flex h-7 w-7 items-center justify-center rounded text-[#939EAE] transition-colors hover:bg-[#1E2530] hover:text-[#F3F5F8]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Hover Tooltip */}
      {hoveredMuscle && (
        <div className="pointer-events-none absolute top-2 left-2 z-10 max-w-[210px] rounded-lg border border-[#333D4D] bg-[#0D1117]/95 px-3 py-2 shadow-xl backdrop-blur">
          <div className="text-xs font-semibold text-[#F3F5F8]">{hoveredMuscle.nameZh}</div>
          <div className="text-[11px] text-[#939EAE]">{hoveredMuscle.nameEn}</div>
          {mode === 'heatmap' && hoveredMetric && (
            <div className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: getVolumeStatusMeta(hoveredMetric.status).color }}
              />
              <span className="text-[#F3F5F8] font-medium">{hoveredMetric.effectiveSets} 有效组</span>
              <span className="text-[#939EAE]">
                · {getVolumeStatusMeta(hoveredMetric.status).shortLabel}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          onPointerUp();
          setHoveredId(null);
        }}
        className={`relative w-full overflow-hidden rounded-xl border border-[#1E2530] bg-[#0C0F14] ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{ height: compact ? '380px' : '540px' }}
      >
        <div
          className="flex h-full w-full items-center justify-center transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <svg
            viewBox="0 0 360 720"
            className="h-full w-auto max-w-full"
            role="img"
            aria-label={view === 'front' ? '人体正面肌群解剖图' : '人体背面肌群解剖图'}
          >
            {/* Subtle anatomical centerline */}
            <line
              x1="180"
              y1="24"
              x2="180"
              y2="695"
              stroke="#181F29"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Base Human Silhouette */}
            <g fill="#121720" stroke="#283242" strokeWidth="1.6" strokeLinejoin="round">
              {/* Head */}
              <ellipse cx="180" cy="52" rx="23" ry="29" />
              {/* Neck */}
              <path d="M167,79 L193,79 L197,114 L163,114 Z" />
              {/* Torso + Arms + Legs structural outline */}
              <path
                d="M163,112 L116,122 C94,126 82,144 78,172 L72,250 L54,344 L48,374 C47,382 54,385 60,378 L68,354 L88,266 L104,254 L122,208 L124,332 L114,394 L112,494 L122,538 L120,654 L112,692 C112,700 132,704 146,698 L150,670 L158,540 L170,510 L178,392 L182,392 L190,510 L202,540 L210,670 L214,698 C228,704 248,700 248,692 L240,654 L238,538 L248,494 L246,394 L236,332 L238,208 L256,254 L272,266 L292,354 L300,378 C306,385 313,382 312,374 L306,344 L288,250 L282,172 C278,144 266,126 244,122 L197,112 Z"
              />
              {/* Knee caps / elbow joint hints */}
              <ellipse cx="141" cy="524" rx="13" ry="11" fill="#151B24" stroke="#263040" strokeWidth="1.2" />
              <ellipse cx="219" cy="524" rx="13" ry="11" fill="#151B24" stroke="#263040" strokeWidth="1.2" />
            </g>

            {/* Interactive Muscle Groups */}
            {specs.map((spec) => {
              const fill = getFillColor(spec.muscleId);
              const stroke = getStrokeColor(spec.muscleId);
              const isSelected =
                mode === 'quiz'
                  ? highlightOnlyMuscleId === spec.muscleId
                  : selectedMuscleId === spec.muscleId;
              const isInteractive = mode !== 'quiz' && Boolean(onSelectMuscle);

              return (
                <g
                  key={spec.muscleId}
                  onMouseEnter={() => setHoveredId(spec.muscleId)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (isInteractive && onSelectMuscle) {
                      onSelectMuscle(spec.muscleId);
                    }
                  }}
                  className={isInteractive ? 'cursor-pointer' : ''}
                  role={isInteractive ? 'button' : undefined}
                  aria-label={MUSCLE_MAP[spec.muscleId]?.nameZh}
                >
                  {spec.paths.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSelected ? 1.8 : 1.1}
                      className="transition-colors duration-150"
                      style={{
                        filter: isSelected ? 'drop-shadow(0 0 6px rgba(200, 245, 66, 0.35))' : undefined,
                      }}
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Subtle orientation label */}
        <div className="pointer-events-none absolute bottom-2.5 left-3 text-[11px] font-medium tracking-wide text-[#647084]">
          {view === 'front' ? 'ANTERIOR · 正面' : 'POSTERIOR · 背面'}
        </div>
      </div>
    </div>
  );
};
