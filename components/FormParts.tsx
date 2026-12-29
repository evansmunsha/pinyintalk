"use client";

import { useId, type ReactNode } from "react";
import { Bi } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import type { Label } from "@/lib/ui-text";

// Small form pieces shared by the teacher form, the profile form and the admin pages.

// A text field with its label and the tone keyboard icon.
export function ToneField({ label, value, onChange, max, min, rows, required, counter = false, placeholder, help }: {
  label: Label;
  value: string;
  onChange: (value: string) => void;
  max: number;
  min?: number;
  /** With rows it becomes a tall text box. */
  rows?: number;
  required?: boolean;
  /** Shows how many characters are used. */
  counter?: boolean;
  placeholder?: string;
  /** A short line under the box, for example "Example: Wáng Měilì". */
  help?: string;
}) {
  const id = useId();
  const shared = { id, required, maxLength: max, minLength: min, placeholder };
  const belowInput = counter ? <small className="form-count">{value.trim().length} / {max}{min ? ` (at least ${min})` : ""}</small> : undefined;
  return (
    <div className="form-field">
      <label htmlFor={id}><Bi label={label} reportable={false} /></label>
      {rows
        ? <ToneTextInput as="textarea" value={value} onChange={onChange} inputProps={{ ...shared, rows }} belowInput={belowInput} />
        : <ToneTextInput value={value} onChange={onChange} inputProps={shared} belowInput={belowInput} />}
      {help && <p className="form-help">{help}</p>}
    </div>
  );
}

// A group of choices where more than one can be picked.
export function ChoiceField({ label, options, value, onChange, help }: { label: Label; help?: string; options: Record<string, Label>; value: string[]; onChange: (value: string[]) => void }) {
  return (
    <fieldset className="form-field">
      <legend><Bi label={label} reportable={false} /></legend>
      <div className="form-choices">
        {Object.entries(options).map(([key, option]) => (
          <label key={key} className="form-choice">
            <input type="checkbox" checked={value.includes(key)} onChange={(event) => onChange(event.target.checked ? [...value, key] : value.filter((item) => item !== key))} />
            <Bi label={option} reportable={false} />
          </label>
        ))}
      </div>
      {help && <p className="form-help">{help}</p>}
    </fieldset>
  );
}

// One tick box with a label.
export function CheckField({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className="form-choice">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{children}</span>
    </label>
  );
}
