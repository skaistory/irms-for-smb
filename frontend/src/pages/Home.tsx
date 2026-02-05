import { Link } from 'react-router-dom'

export function Home() {
  return (
    <div>
      <h1>IRMS</h1>
      <p>Internal Record Management System</p>
      <p><Link to="/doc-types">DocTypes 관리</Link></p>
    </div>
  )
}
