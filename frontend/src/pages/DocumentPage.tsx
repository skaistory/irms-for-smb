import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { DynamicForm } from "../components/DynamicForm";
import type { DocType, Doc } from "../types";

export function DocumentPage() {
  const { doc_type_id, document_id } = useParams<{ doc_type_id: string; document_id: string }>();
  const navigate = useNavigate();
  const { apiFetch } = useApi();

  const isCreate = !document_id;

  const [docType, setDocType] = useState<DocType | null>(null);
  const [content, setContent] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const dtRes = await apiFetch(`/api/doc-types/${doc_type_id}`);
        if (!dtRes.ok) throw new Error(`DocType 조회 실패: ${dtRes.status}`);
        const dt = (await dtRes.json()) as DocType;
        if (!mounted) return;
        setDocType(dt);

        if (!isCreate) {
          const docRes = await apiFetch(`/api/doc-types/${doc_type_id}/documents/${document_id}`);
          if (!docRes.ok) throw new Error(`문서 조회 실패: ${docRes.status}`);
          const doc = (await docRes.json()) as Doc;
          if (!mounted) return;
          setContent(doc.content);
        }
      } catch (err) {
        if (mounted) setError((err as Error).message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => { mounted = false; };
  }, [doc_type_id, document_id, isCreate, apiFetch]);

  const handleDelete = async () => {
    if (!confirm("이 문서를 삭제할까요? 이 작업은 되돌릴 수 없습니다.")) return;
    try {
      const res = await apiFetch(`/api/doc-types/${doc_type_id}/documents/${document_id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`삭제 실패: ${res.status}`);
      navigate(`/doc-types/${doc_type_id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setFieldErrors({});
    try {
      const url = isCreate
        ? `/api/doc-types/${doc_type_id}/documents`
        : `/api/doc-types/${doc_type_id}/documents/${document_id}`;

      const res = await apiFetch(url, {
        method: isCreate ? "POST" : "PUT",
        body: JSON.stringify({ content }),
      });

      if (res.status === 422) {
        const body = (await res.json()) as { detail: Array<{ field: string; error: string }> };
        const errs: Record<string, string> = {};
        body.detail.forEach((e) => { errs[e.field] = e.error; });
        setFieldErrors(errs);
        return;
      }
      if (!res.ok) throw new Error(`저장 실패: ${res.status}`);

      navigate(`/doc-types/${doc_type_id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (loading) return <p>로딩 중…</p>;
  if (error) return <p style={{ color: "#c00" }}>오류: {error}</p>;
  if (!docType) return null;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: 24 }}>
      <h2>{isCreate ? "문서 생성" : "문서 편집"}</h2>
      <h3 style={{ color: "#555", margin: "0 0 20px" }}>{docType.title}</h3>

      <DynamicForm fieldsMeta={docType.fields_meta} content={content} onChange={setContent} errors={fieldErrors} />

      <div style={{ marginTop: 24, display: "flex", gap: 8 }}>
        <button onClick={handleSubmit}>저장</button>
        <button onClick={() => navigate(`/doc-types/${doc_type_id}`)} style={{ background: "#eee", border: "1px solid #ccc" }}>취소</button>
        {!isCreate && (
          <button
            onClick={handleDelete}
            style={{ marginLeft: "auto", color: "#c00", border: "1px solid #c00", background: "none", cursor: "pointer", padding: "6px 14px", borderRadius: 4 }}
          >삭제</button>
        )}
      </div>
    </div>
  );
}
