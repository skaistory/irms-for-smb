import { useState } from "react";
import { DndContext, closestCenter, useSensors, useSensor, PointerSensor } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { FieldMeta } from "../types";

interface FormDesignerProps {
  initialFields: FieldMeta[];
  onSave: (fields: FieldMeta[]) => void;
}

export function FormDesigner({ initialFields, onSave }: FormDesignerProps) {
  const [fields, setFields] = useState<FieldMeta[]>(initialFields);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setFields((prev) => {
        const activeIdx = prev.findIndex((f) => f.id === String(active.id));
        const overIdx = prev.findIndex((f) => f.id === String(over.id));
        return arrayMove(prev, activeIdx, overIdx);
      });
    }
  };

  const addField = () => {
    setFields((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: "", label: "", type: "text" as const, required: false, options: null },
    ]);
  };

  const updateField = (id: string, updates: Partial<FieldMeta>) => {
    setFields((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const merged = { ...f, ...updates };
        if (updates.type && updates.type !== "select") merged.options = null;
        if (updates.type === "select" && !merged.options) merged.options = [];
        return merged;
      })
    );
  };

  const deleteField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSave = () => {
    const errors: string[] = [];
    const namesSeen = new Set<string>();

    fields.forEach((f, idx) => {
      const label = `필드 #${idx + 1}`;
      if (!f.label.trim()) errors.push(`${label}: 표시명이 비어있습니다`);
      if (!f.name.trim()) {
        errors.push(`${label}: 키 이름이 비어있습니다`);
      } else {
        if (!/^[a-z][a-z0-9_]*$/.test(f.name))
          errors.push(`${label} "${f.name}": 키 이름은 소문자로 시작하고 소문자·숫자·밑줄만 사용 가능합니다`);
        if (namesSeen.has(f.name))
          errors.push(`${label} "${f.name}": 중복된 키 이름입니다`);
        namesSeen.add(f.name);
      }
    });

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors([]);
    onSave(fields);
  };

  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
          {fields.map((field) => (
            <SortableFieldItem
              key={field.id}
              field={field}
              onUpdate={(u) => updateField(field.id, u)}
              onDelete={() => deleteField(field.id)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {fields.length === 0 && <p style={{ color: "#999", fontStyle: "italic" }}>필드가 없습니다. 아래 버튼으로 추가하세요.</p>}

      {validationErrors.length > 0 && (
        <ul style={{ color: "#c00", fontSize: 13, marginTop: 8, paddingLeft: 18 }}>
          {validationErrors.map((msg, i) => <li key={i}>{msg}</li>)}
        </ul>
      )}

      <div style={{ marginTop: 12 }}>
        <button onClick={addField}>필드 추가</button>
        <button onClick={() => handleSave()} style={{ marginLeft: 8 }}>저장</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sortable field item (drag handle + summary / inline edit form)
// ---------------------------------------------------------------------------

interface SortableFieldItemProps {
  field: FieldMeta;
  onUpdate: (updates: Partial<FieldMeta>) => void;
  onDelete: () => void;
}

function SortableFieldItem({ field, onUpdate, onDelete }: SortableFieldItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: field.id });
  const [editing, setEditing] = useState(false);

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        border: "1px solid #ddd",
        borderRadius: 6,
        padding: "10px 12px",
        marginBottom: 8,
        background: "#fff",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      {/* drag handle */}
      <div {...listeners} style={{ cursor: "grab", userSelect: "none", color: "#999", fontSize: 18 }}>
        ⠿
      </div>

      {editing ? (
        <div style={{ flex: 1 }}>
          <FieldEditForm field={field} onUpdate={onUpdate} />
          <button onClick={() => setEditing(false)} style={{ fontSize: 12, marginTop: 4 }}>완료</button>
        </div>
      ) : (
        <div style={{ flex: 1 }}>
          <span style={{ fontWeight: 600 }}>{field.label || "(제목 없음)"}</span>
          <span style={{ color: "#888", fontSize: 13, marginLeft: 8 }}>
            [{field.type}] {field.name || "(키 미입력)"}
            {field.required && <span style={{ color: "#c00" }}> *필수</span>}
          </span>
        </div>
      )}

      <button onClick={() => setEditing(!editing)} style={{ fontSize: 13 }}>편집</button>
      <button onClick={onDelete} style={{ fontSize: 13, color: "#c00" }}>삭제</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inline field-edit form (label, name, type, required, options)
// ---------------------------------------------------------------------------

interface FieldEditFormProps {
  field: FieldMeta;
  onUpdate: (updates: Partial<FieldMeta>) => void;
}

function FieldEditForm({ field, onUpdate }: FieldEditFormProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div>
        <label style={{ fontSize: 12, color: "#555" }}>표시명</label>
        <br />
        <input
          style={{ padding: "4px 8px", fontSize: 13, width: 180 }}
          value={field.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
        />
      </div>
      <div>
        <label style={{ fontSize: 12, color: "#555" }}>키 이름</label>
        <br />
        <input
          style={{ padding: "4px 8px", fontSize: 13, width: 180 }}
          value={field.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
        />
      </div>
      <div>
        <label style={{ fontSize: 12, color: "#555" }}>타입</label>
        <br />
        <select
          style={{ padding: "4px 8px", fontSize: 13, width: 180 }}
          value={field.type}
          onChange={(e) => onUpdate({ type: e.target.value as FieldMeta["type"] })}
        >
          <option value="text">Text</option>
          <option value="number">Number</option>
          <option value="date">Date</option>
          <option value="select">Select</option>
        </select>
      </div>
      <div>
        <label style={{ fontSize: 12 }}>
          <input type="checkbox" checked={field.required} onChange={(e) => onUpdate({ required: e.target.checked })} />
          {" "}필수
        </label>
      </div>
      {field.type === "select" && (
        <div>
          <label style={{ fontSize: 12, color: "#555" }}>선택지 (줄바꿈으로 구분)</label>
          <br />
          <textarea
            style={{ padding: "4px 8px", fontSize: 13, width: 180, minHeight: 60 }}
            value={(field.options ?? []).join("\n")}
            onChange={(e) => onUpdate({ options: e.target.value.split("\n").filter(Boolean) })}
          />
        </div>
      )}
    </div>
  );
}
