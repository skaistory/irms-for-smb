import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { CSSProperties } from "react";
import { useApi } from "../hooks/useApi";
import type { DocType } from "../types";

export function DocTypes() {
  const { apiFetch } = useApi();
  const [docTypes, setDocTypes] = useState<DocType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch("/api/doc-types")
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status}`);
        return res.json() as Promise<DocType[]>;
      })
      .then(setDocTypes)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [apiFetch]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`DocType "${name}"을 삭제하면 관련 문서도 모두 삭제됩니다.\n정말 삭제할까요?`)) return;
    try {
      const res = await apiFetch(`/api/doc-types/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`삭제 실패: ${res.status}`);
      setDocTypes((prev) => prev.filter((dt) => dt.id !== id));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (loading) return <p>로딩 중…</p>;
  if (error) return <p style={{ color: "#c00" }}>오류: {error}</p>;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>DocType 목록</h2>
        <Link to="/doc-types/new">
          <button>DocType 추가</button>
        </Link>
      </div>

      {docTypes.length === 0 ? (
        <p style={{ color: "#666" }}>등록된 DocType가 없습니다.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc" }}>
              <th style={thStyle}>이름</th>
              <th style={thStyle}>제목</th>
              <th style={thStyle}>필드 수</th>
              <th style={thStyle}>생성일</th>
              <th style={thStyle} />
            </tr>
          </thead>
          <tbody>
            {docTypes.map((dt) => (
              <tr key={dt.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={tdStyle}>
                  <Link to={`/doc-types/${dt.id}`} style={{ color: "#2563eb" }}>{dt.name}</Link>
                </td>
                <td style={tdStyle}>{dt.title}</td>
                <td style={tdStyle}>{dt.fields_meta.length}</td>
                <td style={tdStyle}>{new Date(dt.created_at).toLocaleString()}</td>
                <td style={tdStyle}>
                  <button
                    onClick={() => void handleDelete(dt.id, dt.name)}
                    style={{ color: "#c00", border: "1px solid #c00", background: "none", cursor: "pointer", padding: "2px 8px", borderRadius: 4, fontSize: 13 }}
                  >삭제</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const thStyle: CSSProperties = { textAlign: "left", padding: "8px 12px", fontSize: 13 };
const tdStyle: CSSProperties = { padding: "8px 12px", fontSize: 14 };
