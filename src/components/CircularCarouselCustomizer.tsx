import React from 'react';
import { ChevronDown, RotateCcw, Save, Loader2, Check } from 'lucide-react';
import {
  CircularCarouselAutoplay,
  CircularCarouselDirection,
  CircularCarouselIntro,
  CircularCarouselPreset,
  CIRCULAR_CAROUSEL_PRESETS,
} from './CircularCarousel';

export type CircularCarouselAspectKey = 'tall' | 'portrait' | 'square' | 'landscape' | 'wide';

export interface CircularCarouselConfig {
  preset: CircularCarouselPreset;
  intro: CircularCarouselIntro;
  aspect: CircularCarouselAspectKey;
  cardWidth: number;
  gap: number;
  curve: number;
  tilt: number;
  perspective: number;
  autoplay: CircularCarouselAutoplay;
  speed: number;
  interval: number;
  direction: CircularCarouselDirection;
  momentum: number;
  parallax: number;
  stretch: number;
  snap: boolean;
  pauseOnHover: boolean;
  focusOnClick: boolean;
  draggable: boolean;
  fadeColor: string;
  depthFade: number;
  innerShade: number;
  cornerRadius: number;
  captions: boolean;
}

export const ASPECT_RATIO_MAP: Record<CircularCarouselAspectKey, { label: string; ratio: number }> = {
  tall: { label: 'Tall', ratio: 0.78 },
  portrait: { label: 'Portrait', ratio: 0.67 },
  square: { label: 'Square', ratio: 1 },
  landscape: { label: 'Landscape', ratio: 1.33 },
  wide: { label: 'Wide', ratio: 1.6 },
};

export const DEFAULT_CAROUSEL_CONFIG: CircularCarouselConfig = {
  preset: 'cylinder',
  intro: 'rise',
  aspect: 'tall',
  cardWidth: 220,
  gap: 25,
  curve: 1,
  tilt: -5,
  perspective: 2500,
  autoplay: 'drift',
  speed: 14,
  interval: 3,
  direction: 'left',
  momentum: 0.6,
  parallax: 0.3,
  stretch: 0.5,
  snap: true,
  pauseOnHover: true,
  focusOnClick: true,
  draggable: true,
  fadeColor: '#120f17',
  depthFade: 0.55,
  innerShade: 0.6,
  cornerRadius: 12,
  captions: false,
};

export function sanitizeCarouselConfig(
  raw?: Partial<CircularCarouselConfig> | null
): CircularCarouselConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CAROUSEL_CONFIG };
  return {
    preset: raw.preset && raw.preset in CIRCULAR_CAROUSEL_PRESETS ? raw.preset : DEFAULT_CAROUSEL_CONFIG.preset,
    intro:
      raw.intro && ['assemble', 'rise', 'spin', 'none'].includes(raw.intro)
        ? raw.intro
        : DEFAULT_CAROUSEL_CONFIG.intro,
    aspect:
      raw.aspect && raw.aspect in ASPECT_RATIO_MAP
        ? raw.aspect
        : DEFAULT_CAROUSEL_CONFIG.aspect,
    cardWidth: typeof raw.cardWidth === 'number' && !Number.isNaN(raw.cardWidth) ? raw.cardWidth : DEFAULT_CAROUSEL_CONFIG.cardWidth,
    gap: typeof raw.gap === 'number' && !Number.isNaN(raw.gap) ? raw.gap : DEFAULT_CAROUSEL_CONFIG.gap,
    curve: typeof raw.curve === 'number' && !Number.isNaN(raw.curve) ? raw.curve : DEFAULT_CAROUSEL_CONFIG.curve,
    tilt: typeof raw.tilt === 'number' && !Number.isNaN(raw.tilt) ? raw.tilt : DEFAULT_CAROUSEL_CONFIG.tilt,
    perspective: typeof raw.perspective === 'number' && !Number.isNaN(raw.perspective) ? raw.perspective : DEFAULT_CAROUSEL_CONFIG.perspective,
    autoplay:
      raw.autoplay && ['drift', 'step', 'off'].includes(raw.autoplay)
        ? raw.autoplay
        : DEFAULT_CAROUSEL_CONFIG.autoplay,
    speed: typeof raw.speed === 'number' && !Number.isNaN(raw.speed) ? raw.speed : DEFAULT_CAROUSEL_CONFIG.speed,
    interval: typeof raw.interval === 'number' && !Number.isNaN(raw.interval) ? raw.interval : DEFAULT_CAROUSEL_CONFIG.interval,
    direction:
      raw.direction === 'right' || raw.direction === 'left'
        ? raw.direction
        : DEFAULT_CAROUSEL_CONFIG.direction,
    momentum: typeof raw.momentum === 'number' && !Number.isNaN(raw.momentum) ? raw.momentum : DEFAULT_CAROUSEL_CONFIG.momentum,
    parallax: typeof raw.parallax === 'number' && !Number.isNaN(raw.parallax) ? raw.parallax : DEFAULT_CAROUSEL_CONFIG.parallax,
    stretch: typeof raw.stretch === 'number' && !Number.isNaN(raw.stretch) ? raw.stretch : DEFAULT_CAROUSEL_CONFIG.stretch,
    snap: typeof raw.snap === 'boolean' ? raw.snap : DEFAULT_CAROUSEL_CONFIG.snap,
    pauseOnHover: typeof raw.pauseOnHover === 'boolean' ? raw.pauseOnHover : DEFAULT_CAROUSEL_CONFIG.pauseOnHover,
    focusOnClick: typeof raw.focusOnClick === 'boolean' ? raw.focusOnClick : DEFAULT_CAROUSEL_CONFIG.focusOnClick,
    draggable: typeof raw.draggable === 'boolean' ? raw.draggable : DEFAULT_CAROUSEL_CONFIG.draggable,
    fadeColor:
      typeof raw.fadeColor === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw.fadeColor.trim())
        ? raw.fadeColor.trim()
        : DEFAULT_CAROUSEL_CONFIG.fadeColor,
    depthFade: typeof raw.depthFade === 'number' && !Number.isNaN(raw.depthFade) ? raw.depthFade : DEFAULT_CAROUSEL_CONFIG.depthFade,
    innerShade: typeof raw.innerShade === 'number' && !Number.isNaN(raw.innerShade) ? raw.innerShade : DEFAULT_CAROUSEL_CONFIG.innerShade,
    cornerRadius: typeof raw.cornerRadius === 'number' && !Number.isNaN(raw.cornerRadius) ? raw.cornerRadius : DEFAULT_CAROUSEL_CONFIG.cornerRadius,
    captions: typeof raw.captions === 'boolean' ? raw.captions : DEFAULT_CAROUSEL_CONFIG.captions,
  };
}

interface SliderTileProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  disabled?: boolean;
  onChange: (val: number) => void;
}

const TICK_POSITIONS = [12, 24, 36, 48, 60, 72, 84];

const SliderTile: React.FC<SliderTileProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  disabled = false,
  onChange,
}) => {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const formattedValue =
    step < 1 ? Number(value.toFixed(2)).toString() : Math.round(value).toString();

  return (
    <div
      className={`relative h-11 rounded-lg bg-[#17151f] border border-white/[0.06] overflow-hidden select-none transition-opacity ${
        disabled ? 'opacity-40' : 'hover:border-white/[0.13]'
      }`}
    >
      {/* Subtle vertical tick marks matching pic-1 */}
      <div className="pointer-events-none absolute inset-0 flex items-center">
        {TICK_POSITIONS.map((pos) => (
          <span
            key={pos}
            style={{ left: `${pos}%` }}
            className="absolute top-1/2 -translate-y-1/2 w-[1.5px] h-2 rounded-full bg-white/[0.08]"
          />
        ))}
      </div>

      {/* Filled scrub progress bar */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 bg-white/[0.065] transition-[width] duration-75"
        style={{ width: `${pct}%` }}
      >
        <span
          className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-[3.5px] h-5 rounded-full transition-colors ${
            disabled ? 'bg-white/25' : 'bg-white/80 shadow-[0_0_8px_rgba(255,255,255,0.28)]'
          }`}
        />
      </div>

      {/* Label & numeric readout */}
      <div className="pointer-events-none relative z-10 h-full px-3.5 flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-zinc-400 whitespace-nowrap truncate">
          {label}
        </span>
        <span className="text-[13px] font-semibold text-zinc-100 tabular-nums whitespace-nowrap shrink-0">
          {formattedValue}
          {unit}
        </span>
      </div>

      {/* Native range input for smooth pointer drag & full keyboard accessibility */}
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="absolute inset-0 z-20 w-full h-full opacity-0 cursor-ew-resize disabled:cursor-not-allowed"
      />
    </div>
  );
};

interface SelectTileProps<T extends string> {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (val: T) => void;
}

function SelectTile<T extends string>({
  label,
  value,
  options,
  onChange,
}: SelectTileProps<T>) {
  const activeOption = options.find((o) => o.value === value) || options[0];

  return (
    <div className="relative h-11 rounded-lg bg-[#17151f] border border-white/[0.06] hover:border-white/[0.13] transition-colors flex items-center justify-between px-3.5">
      <span className="text-[13px] font-medium text-zinc-400 whitespace-nowrap truncate pointer-events-none">
        {label}
      </span>
      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-100 pointer-events-none whitespace-nowrap shrink-0">
        <span>{activeOption?.label}</span>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
      </div>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer bg-[#17151f] text-zinc-100"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#17151f] text-zinc-100">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface ToggleTileProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleTile: React.FC<ToggleTileProps> = ({ label, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="h-11 w-full rounded-lg bg-[#17151f] border border-white/[0.06] hover:border-white/[0.13] transition-colors px-3.5 flex items-center justify-between gap-2 cursor-pointer text-left"
  >
    <span className="text-[13px] font-medium text-zinc-400 whitespace-nowrap truncate">
      {label}
    </span>
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center w-10 h-[22px] rounded-full transition-colors duration-200 shrink-0 ${
        checked ? 'bg-zinc-200' : 'bg-[#2c2836]'
      }`}
    >
      <span
        className={`inline-block w-[16px] h-[16px] rounded-full transition-transform duration-200 ${
          checked
            ? 'translate-x-[21px] bg-[#14121b]'
            : 'translate-x-[3px] bg-zinc-400'
        }`}
      />
    </span>
  </button>
);

export interface CircularCarouselCustomizerProps {
  config: CircularCarouselConfig;
  onChange: (next: CircularCarouselConfig) => void;
  onReset?: () => void;
  onReplayIntro?: () => void;
  onSaveDefault?: () => void;
  isSavingDefault?: boolean;
  savedDefaultSuccess?: boolean;
  title?: string;
  className?: string;
}

const CircularCarouselCustomizer: React.FC<CircularCarouselCustomizerProps> = ({
  config,
  onChange,
  onReset,
  onReplayIntro,
  onSaveDefault,
  isSavingDefault = false,
  savedDefaultSuccess = false,
  title = 'Customize',
  className = '',
}) => {
  const [hexDraft, setHexDraft] = React.useState(config.fadeColor);

  React.useEffect(() => {
    setHexDraft(config.fadeColor);
  }, [config.fadeColor]);

  const update = <K extends keyof CircularCarouselConfig>(
    key: K,
    value: CircularCarouselConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  const handlePresetChange = (nextPreset: CircularCarouselPreset) => {
    const presetDefaults = CIRCULAR_CAROUSEL_PRESETS[nextPreset];
    onChange({
      ...config,
      preset: nextPreset,
      tilt: presetDefaults.tilt,
      curve: presetDefaults.curve,
      perspective:
        presetDefaults.perspective > 0 ? presetDefaults.perspective : config.perspective,
    });
  };

  const handleIntroChange = (nextIntro: CircularCarouselIntro) => {
    onChange({ ...config, intro: nextIntro });
    onReplayIntro?.();
  };

  const handleHexInputChange = (val: string) => {
    setHexDraft(val);
    const cleaned = val.trim();
    if (/^#[0-9a-f]{6}$/i.test(cleaned)) {
      update('fadeColor', cleaned.toLowerCase());
    }
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      onChange({ ...DEFAULT_CAROUSEL_CONFIG });
    }
    onReplayIntro?.();
  };

  const isOrbit = config.preset === 'orbit';
  const isPanorama = config.preset === 'panorama';

  return (
    <div
      className={`rounded-2xl bg-[#110f17] border border-white/[0.08] p-4 sm:p-5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] ${className}`}
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-3 pb-3.5">
        <h3 className="text-[15px] font-semibold tracking-tight text-zinc-100">{title}</h3>
        <div className="flex items-center gap-2">
          {onSaveDefault && (
            <button
              type="button"
              onClick={onSaveDefault}
              disabled={isSavingDefault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isSavingDefault ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedDefaultSuccess ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{savedDefaultSuccess ? 'Defaults Saved' : 'Save Default'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Inner Controls Well (8 Rows x 3 Columns matching pic-1) */}
      <div className="rounded-xl bg-[#0b0910] border border-white/[0.05] p-2.5 sm:p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {/* Row 1: Preset, Intro, Aspect */}
        <SelectTile<CircularCarouselPreset>
          label="Preset"
          value={config.preset}
          onChange={handlePresetChange}
          options={[
            { value: 'cylinder', label: 'Cylinder' },
            { value: 'orbit', label: 'Orbit' },
            { value: 'wheel', label: 'Wheel' },
            { value: 'panorama', label: 'Panorama' },
          ]}
        />
        <SelectTile<CircularCarouselIntro>
          label="Intro"
          value={config.intro}
          onChange={handleIntroChange}
          options={[
            { value: 'rise', label: 'Rise' },
            { value: 'assemble', label: 'Assemble' },
            { value: 'spin', label: 'Spin' },
            { value: 'none', label: 'None' },
          ]}
        />
        <SelectTile<CircularCarouselAspectKey>
          label="Aspect"
          value={config.aspect}
          onChange={(val) => update('aspect', val)}
          options={[
            { value: 'tall', label: 'Tall' },
            { value: 'portrait', label: 'Portrait' },
            { value: 'square', label: 'Square' },
            { value: 'landscape', label: 'Landscape' },
            { value: 'wide', label: 'Wide' },
          ]}
        />

        {/* Row 2: Card Width, Gap, Curve */}
        <SliderTile
          label="Card Width"
          value={config.cardWidth}
          min={120}
          max={360}
          step={5}
          unit="px"
          onChange={(val) => update('cardWidth', val)}
        />
        <SliderTile
          label="Gap"
          value={config.gap}
          min={0}
          max={80}
          step={1}
          unit="px"
          onChange={(val) => update('gap', val)}
        />
        <SliderTile
          label="Curve"
          value={config.curve}
          min={0}
          max={1}
          step={0.05}
          disabled={isOrbit}
          onChange={(val) => update('curve', val)}
        />

        {/* Row 3: Tilt, Perspective, Autoplay */}
        <SliderTile
          label="Tilt"
          value={config.tilt}
          min={-35}
          max={35}
          step={1}
          unit="°"
          onChange={(val) => update('tilt', val)}
        />
        <SliderTile
          label="Perspective"
          value={config.perspective}
          min={600}
          max={4000}
          step={50}
          unit="px"
          disabled={isPanorama}
          onChange={(val) => update('perspective', val)}
        />
        <SelectTile<CircularCarouselAutoplay>
          label="Autoplay"
          value={config.autoplay}
          onChange={(val) => update('autoplay', val)}
          options={[
            { value: 'drift', label: 'Drift' },
            { value: 'step', label: 'Step' },
            { value: 'off', label: 'Off' },
          ]}
        />

        {/* Row 4: Speed, Interval, Direction */}
        <SliderTile
          label="Speed"
          value={config.speed}
          min={1}
          max={60}
          step={1}
          unit="°/s"
          disabled={config.autoplay !== 'drift'}
          onChange={(val) => update('speed', val)}
        />
        <SliderTile
          label="Interval"
          value={config.interval}
          min={0.5}
          max={10}
          step={0.5}
          unit="s"
          disabled={config.autoplay !== 'step'}
          onChange={(val) => update('interval', val)}
        />
        <SelectTile<CircularCarouselDirection>
          label="Direction"
          value={config.direction}
          onChange={(val) => update('direction', val)}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'right', label: 'Right' },
          ]}
        />

        {/* Row 5: Momentum, Parallax, Stretch */}
        <SliderTile
          label="Momentum"
          value={config.momentum}
          min={0}
          max={1}
          step={0.05}
          onChange={(val) => update('momentum', val)}
        />
        <SliderTile
          label="Parallax"
          value={config.parallax}
          min={0}
          max={1}
          step={0.05}
          onChange={(val) => update('parallax', val)}
        />
        <SliderTile
          label="Stretch"
          value={config.stretch}
          min={0}
          max={1}
          step={0.05}
          onChange={(val) => update('stretch', val)}
        />

        {/* Row 6: Snap, Pause On Hover, Focus On Click */}
        <ToggleTile
          label="Snap"
          checked={config.snap}
          onChange={(val) => update('snap', val)}
        />
        <ToggleTile
          label="Pause On Hover"
          checked={config.pauseOnHover}
          onChange={(val) => update('pauseOnHover', val)}
        />
        <ToggleTile
          label="Focus On Click"
          checked={config.focusOnClick}
          onChange={(val) => update('focusOnClick', val)}
        />

        {/* Row 7: Draggable, Fade Color, Depth Fade */}
        <ToggleTile
          label="Draggable"
          checked={config.draggable}
          onChange={(val) => update('draggable', val)}
        />
        <div className="h-11 rounded-lg bg-[#17151f] border border-white/[0.06] hover:border-white/[0.13] transition-colors px-3.5 flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-zinc-400 whitespace-nowrap truncate">
            Fade Color
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <label className="relative w-7 h-7 rounded-md border border-white/[0.14] overflow-hidden cursor-pointer shrink-0 block">
              <span
                className="block w-full h-full"
                style={{ backgroundColor: config.fadeColor }}
              />
              <input
                type="color"
                aria-label="Pick fade color"
                value={config.fadeColor}
                onChange={(e) => {
                  const nextColor = e.target.value.toLowerCase();
                  setHexDraft(nextColor);
                  update('fadeColor', nextColor);
                }}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              />
            </label>
            <input
              type="text"
              aria-label="Fade color hex value"
              value={hexDraft}
              onChange={(e) => handleHexInputChange(e.target.value)}
              onBlur={() => setHexDraft(config.fadeColor)}
              maxLength={7}
              className="w-[82px] h-7 rounded-md bg-[#201d2a] border border-white/[0.09] px-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-white/30 text-center"
            />
          </div>
        </div>
        <SliderTile
          label="Depth Fade"
          value={config.depthFade}
          min={0}
          max={1}
          step={0.05}
          onChange={(val) => update('depthFade', val)}
        />

        {/* Row 8: Inner Shade, Corner Radius, Captions */}
        <SliderTile
          label="Inner Shade"
          value={config.innerShade}
          min={0}
          max={1}
          step={0.05}
          onChange={(val) => update('innerShade', val)}
        />
        <SliderTile
          label="Corner Radius"
          value={config.cornerRadius}
          min={0}
          max={40}
          step={1}
          unit="px"
          onChange={(val) => update('cornerRadius', val)}
        />
        <ToggleTile
          label="Captions"
          checked={config.captions}
          onChange={(val) => update('captions', val)}
        />
      </div>
    </div>
  );
};

export default CircularCarouselCustomizer;
