import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { FormDesigner } from "../components/FormDesigner";
import { DocumentList } from "../components/DocumentList";
import type { DocType, FieldMeta } from "../types";

export function DocTypeDetail() {
  const { doc_type_id } = useParams<{ doc_type_id: string }>();
  const navigate = useNavigate();
  const { apiFetch } = useApi();

  const isCreate = !doc_type_id;

  // 공통 상태
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  // 편집 모드 전용
  const [docType, setDocType] = useState<DocType | null>(null);
  const [loading, setLoading] = useState(!isCreate);
  const [activeTab, setActiveTab] = useState<"designer" | "documents">("designer");

  // 편집 모드: DocType 조회
  useEffect(() => {
    if (isCreate) return;
    apiFetch(`/api/doc-types/${doc_type_id}`)
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status}`);
        return res.json() as Promise<DocType>;
      })
      .then((dt) => {
        setDocType(dt);
        setTitle(dt.title);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [doc_type_id, isCreate, apiFetch]);

  const handleSave = async (fields: FieldMeta[]) => {
    setError(null);
    try {
      if (isCreate) {
        const res = await apiFetch("/api/doc-types", {
          method: "POST",
          body: JSON.stringify({ name, title, fields_meta: fields }),
        });
        if (!res.ok) {
          const body = await res.json() as { detail: string };
          throw new Error(typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail));
        }
        const created = (await res.json()) as DocType;
        navigate(`/doc-types/${created.id}`);
      } else {
        const res = await apiFetch(`/api/doc-types/${doc_type_id}`, {
          method: "PUT",
          body: JSON.stringify({ title, fields_meta: fields }),
        });
        if (!res.ok) {
          const body = await res.json() as { detail: string };
          throw new Error(typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail));
        }
        const updated = (await res.json()) as DocType;
        setDocType(updated);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  // ---------------------------------------------------------------------------
  // 생성 모드
  // ---------------------------------------------------------------------------
  if (isCreate) {
    return (
      <div style={{ maxWidth: 640, margin: "0 auto", padding: 24 }}>
        <h2>DocType 생성</h2>
        {error && <p style={{ color: "#c00" }}>오류: {error}</p>}

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>이름 (machine key)</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: leave_request"
            style={{ padding: "6px 10px", width: "100%", boxSizing: "border-box" }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>제목</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 휴가신청"
            style={{ padding: "6px 10px", width: "100%", boxSizing: "border-box" }}
          />
        </div>

        <h3>필드 구성</h3>
        <FormDesigner initialFields={[]} onSave={handleSave} />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 편집 모드
  // ---------------------------------------------------------------------------
  if (loading) return <p>로딩 중…</p>;
  if (error) return <p style={{ color: "#c00" }}>오류: {error}</p>;
  if (!docType) return null;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: 24 }}>
      <h2>{docType.name}</h2>

      <div style={{ marginBottom: 16 }}>
        <label style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>제목</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ padding: "6px 10px", width: "100%", boxSizing: "border-box" }}
        />
      </div>

      {/* 탭 스위치 */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid #ddd", paddingBottom: 4, marginBottom: 16 }}>
        <button
          onClick={() => setActiveTab("designer")}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "6px 14px",
            fontWeight: activeTab === "designer" ? 700 : 400,
            borderBottom: activeTab === "designer" ? "2px solid #2563eb" : "2px solid transparent",
          }}
        >
          Form Designer
        </button>
        <button
          onClick={() => setActiveTab("documents")}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "6px 14px",
            fontWeight: activeTab === "documents" ? 700 : 400,
            borderBottom: activeTab === "documents" ? "2px solid #2563eb" : "2px solid transparent",
          }}
        >
          문서
        </button>
      </div>

      {activeTab === "designer" && <FormDesigner initialFields={docType.fields_meta} onSave={handleSave} />}
      {activeTab === "documents" && <DocumentList docTypeId={docType.id} />}
    </div>
  );
}
