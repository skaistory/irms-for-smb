import type { CSSProperties } from "react";
import type { FieldMeta } from "../types";

interface DynamicFormProps {
  fieldsMeta: FieldMeta[];
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
  errors?: Record<string, string>;
}

export function DynamicForm({ fieldsMeta, content, onChange, errors = {} }: DynamicFormProps) {
  const handleChange = (name: string, value: string) => {
    onChange({ ...content, [name]: value });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {fieldsMeta.map((field) => (
        <div key={field.id}>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
            {field.label}
            {field.required && <span style={{ color: "#c00" }}> *</span>}
          </label>
          {renderInput(field, String(content[field.name] ?? ""), (v) => handleChange(field.name, v))}
          {errors[field.name] && (
            <p style={{ color: "#c00", fontSize: 13, margin: "4px 0 0" }}>{errors[field.name]}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function renderInput(field: FieldMeta, value: string, onChange: (v: string) => void) {
  const style: CSSProperties = { width: "100%", padding: "6px 10px", fontSize: 14, boxSizing: "border-box" };

  switch (field.type) {
    case "text":
      return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} required={field.required} style={style} />;
    case "number":
      return <input type="number" value={value} onChange={(e) => onChange(e.target.value)} required={field.required} style={style} />;
    case "date":
      return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} required={field.required} style={style} />;
    case "select":
      return (
        <select value={value} onChange={(e) => onChange(e.target.value)} required={field.required} style={style}>
          <option value="">-- 선택 --</option>
          {field.options?.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
  }
}
