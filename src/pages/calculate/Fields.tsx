import { useState } from "react";

// =====================================================
// NumberField
// Keeps the text the user is typing separate from the clamped number sent to
// the parent, so clearing "500" to type "450" no longer snaps to the minimum.
// The value is clamped and the text tidied up when the field loses focus.
// =====================================================

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = Infinity,
  step = 1,
}: NumberFieldProps) {
  const [draft, setDraft] = useState(String(value));
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div className="input-group">
      <label htmlFor={id}>{label}</label>

      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={Number.isFinite(max) ? max : undefined}
        step={step}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(n)) onChange(clamp(n));
        }}
        onBlur={() => {
          const n = clamp(Number(draft) || 0);
          onChange(n);
          setDraft(String(n));
        }}
      />
    </div>
  );
}

// =====================================================
// TextField
// =====================================================

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "tel";
  placeholder?: string;
  error?: string;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  error,
}: TextFieldProps) {
  return (
    <div className="input-group">
      <label htmlFor={id}>{label}</label>

      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />

      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

// =====================================================
// SelectField
// =====================================================

interface SelectFieldProps<T extends string | number> {
  id: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function SelectField<T extends string | number>({
  id,
  label,
  value,
  options,
  onChange,
}: SelectFieldProps<T>) {
  return (
    <div className="input-group">
      <label htmlFor={id}>{label}</label>

      <select
        id={id}
        value={String(value)}
        onChange={(e) => {
          const option = options.find(
            (o) => String(o.value) === e.target.value,
          );
          if (option) onChange(option.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// =====================================================
// ResultCard
// =====================================================

export function ResultCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="result-card">
      <span className="result-label">{label}</span>
      <strong>{value}</strong>
      {detail && <span className="result-detail">{detail}</span>}
    </div>
  );
}
