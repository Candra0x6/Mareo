import type { ChangeEvent, CSSProperties, ReactNode } from "react";
import { solToUnits, unitsToSol } from "@/lib/client/launch-form";

type Slider = { min: number; max: number; decimals: number };

type Props = {
  id: string;
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  picks: readonly string[];
  slider?: Slider;
  inputMode: "decimal" | "numeric";
  disabled: boolean;
  invalid: boolean;
  describedBy: string;
  message: ReactNode;
};

export function AmountField({
  id,
  label,
  unit,
  value,
  onChange,
  picks,
  slider,
  inputMode,
  disabled,
  invalid,
  describedBy,
  message,
}: Props) {
  const units = slider ? solToUnits(value, slider.decimals) : null;
  const position = slider ? Math.min(slider.max, Math.max(slider.min, units ?? slider.min)) : 0;
  const fill = slider ? ((position - slider.min) / (slider.max - slider.min)) * 100 : 0;

  return (
    <div className="sb-field sb-amount">
      <label className="sb-label" htmlFor={id}>
        {label}
      </label>
      <div className="sb-amount__display">
        <input
          id={id}
          className="sb-amount__input"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        />
        <span className="sb-amount__unit">{unit}</span>
      </div>
      <div className="sb-picks" role="group" aria-label={`${label} quick picks`}>
        {picks.map((pick) => (
          <button
            key={pick}
            type="button"
            className="sb-pick"
            aria-pressed={value === pick}
            disabled={disabled}
            onClick={() => onChange(pick)}
          >
            {pick}
          </button>
        ))}
      </div>
      {slider ? (
        <input
          type="range"
          className="sb-slider"
          min={slider.min}
          max={slider.max}
          step={1}
          value={position}
          disabled={disabled}
          aria-label={`${label} slider`}
          style={{ "--fill": `${fill}%` } as CSSProperties}
          onChange={(event) => onChange(unitsToSol(Number(event.target.value), slider.decimals))}
        />
      ) : null}
      {message}
    </div>
  );
}
