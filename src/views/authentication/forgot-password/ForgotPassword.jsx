import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CContainer, CForm, CFormInput } from '@coreui/react'
import { api } from '../../../services/api'
export default function ForgotPassword() {
  const [email, setEmail] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [cooldown, setCooldown] = useState(0)
  useEffect(() => {
    if (!cooldown) return
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await api('/auth/admin/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      })
      setMessage(response.message)
      setCooldown(60)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <CContainer className="py-5">
      <CCard className="mx-auto" style={{ maxWidth: 480 }}>
        <CCardBody className="p-4">
          <h1 className="h3">Quên mật khẩu admin</h1>
          <p>Nhập email tài khoản quản trị để nhận liên kết đặt lại mật khẩu.</p>
          {message && <CAlert color="success">{message}</CAlert>}
          {error && <CAlert color="danger">{error}</CAlert>}
          <CForm onSubmit={submit}>
            <CFormInput
              id="forgot-email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              disabled={busy}
              onChange={(e) => setEmail(e.target.value)}
            />
            <CButton className="my-3" type="submit" color="primary" disabled={busy || cooldown > 0}>
              {busy ? 'Đang gửi…' : cooldown ? `Gửi lại sau ${cooldown}s` : 'Gửi liên kết đặt lại'}
            </CButton>
          </CForm>
          <Link to="/authentication/login">Về đăng nhập</Link>
        </CCardBody>
      </CCard>
    </CContainer>
  )
}
