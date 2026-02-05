// 필드 타입 상수 — Form Designer와 동적 폼 렌더링에서 공유
export type FieldType = "text" | "number" | "date" | "select";

// DocType의 fields_meta 배열의 원소 타입
export interface FieldMeta {
  id: string;
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[] | null;
}

// DocType API 응답 타입
export interface DocType {
  id: string;
  name: string;
  title: string;
  fields_meta: FieldMeta[];
  created_at: string;
  updated_at: string;
}

// Document API 응답 타입 (Document는 DOM 글로벌과 충돌하므로 Doc로 명명)
export interface Doc {
  id: string;
  doc_type_id: string;
  state: string;
  content: Record<string, unknown>;
  created_by: string;
  created_at: string;
  updated_at: string;
}
