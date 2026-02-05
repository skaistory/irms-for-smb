import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import type { Doc } from "../types";

interface DocumentListProps {
  docTypeId: string;
}

export function DocumentList({ docTypeId }: DocumentListProps) {
  const { apiFetch } = useApi();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch(`/api/doc-types/${docTypeId}/documents`)
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status}`);
        return res.json() as Promise<Doc[]>;
      })
      .then(setDocs)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [docTypeId, apiFetch]);

  if (loading) return <p>로딩 중…</p>;
  if (error) return <p style={{ color: "#c00" }}>오류: {error}</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>문서 목록</h3>
        <Link to={`/doc-types/${docTypeId}/documents/new`}>
          <button>문서 생성</button>
        </Link>
      </div>

      {docs.length === 0 ? (
        <p style={{ color: "#666" }}>등록된 문서가 없습니다.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc" }}>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>상태</th>
              <th style={thStyle}>생성자</th>
              <th style={thStyle}>생성일</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc) => (
              <tr key={doc.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={tdStyle}>
                  <Link to={`/doc-types/${docTypeId}/documents/${doc.id}`} style={{ color: "#2563eb" }}>
                    {doc.id.slice(0, 8)}…
                  </Link>
                </td>
                <td style={tdStyle}>{doc.state}</td>
                <td style={tdStyle}>{doc.created_by}</td>
                <td style={tdStyle}>{new Date(doc.created_at).toLocaleString()}</td>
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
