import { useId } from "react";
import { AppInput } from "@/components/app/AppInput";
import type { WritingCount } from "../../model/writing";
import { WritingLimit } from "../WritingLimit";

// Public names stay editable in full until the writer confirms them.
export function NameField({
  label,
  placeholder,
  value,
  count,
  taken,
  disabled,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  count: WritingCount;
  taken: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const hint = useId();
  return (
    <div className="name-field">
      <label>
        {label}
        <AppInput
          data-edition-field=""
          data-first=""
          autoComplete="off"
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          aria-invalid={taken || count.excess > 0}
          aria-describedby={hint}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <WritingLimit id={hint} count={count} />
    </div>
  );
}
