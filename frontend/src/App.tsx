import { Link, Routes, Route } from 'react-router-dom'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Callback } from './pages/Callback'
import { DocTypes } from './pages/DocTypes'
import { DocTypeDetail } from './pages/DocTypeDetail'
import { DocumentPage } from './pages/DocumentPage'

export function App() {
  return (
    <div>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/login">Login</Link>
        <Link to="/doc-types">DocTypes</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/callback" element={<Callback />} />
        <Route path="/doc-types" element={<DocTypes />} />
        <Route path="/doc-types/new" element={<DocTypeDetail />} />
        <Route path="/doc-types/:doc_type_id" element={<DocTypeDetail />} />
        <Route path="/doc-types/:doc_type_id/documents/new" element={<DocumentPage />} />
        <Route path="/doc-types/:doc_type_id/documents/:document_id" element={<DocumentPage />} />
      </Routes>
    </div>
  )
}
