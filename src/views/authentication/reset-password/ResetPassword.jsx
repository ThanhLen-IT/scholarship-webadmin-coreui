import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CAlert, CButton, CCard, CCardBody, CContainer, CForm, CFormInput } from '@coreui/react'
import { useAuth } from '../../../auth/AuthContext'
import { api } from '../../../services/api'
export default function ResetPassword() {
  const { logout } = useAuth()
  const [params, setParams] = useSearchParams()
  const [token] = useState(
    () => params.get('token') || new URLSearchParams(window.location.search).get('token') || '',
  )
  const [password, setPassword] = useState(''),
    [confirm, setConfirm] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [done, setDone] = useState(false)
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'referrer'
    meta.content = 'no-referrer'
    document.head.appendChild(meta)
    if (params.has('token')) setParams({}, { replace: true })
    if (window.location.search)
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.hash,
      )
    return () => meta.remove()
  }, [params, setParams])
  async function submit(event) {
    event.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    setBusy(true)
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, new_password: password } })
      setDone(true)
      logout('Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  const valid = /^[a-f0-9]{64}$/.test(token)
  return (
    <CContainer className="py-5">
      <CCard className="mx-auto" style={{ maxWidth: 480 }}>
        <CCardBody className="p-4">
          <h1 className="h3">Đặt lại mật khẩu</h1>
          {error && <CAlert color="danger">{error}</CAlert>}
          {done ? (
            <CAlert color="success">Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.</CAlert>
          ) : !valid ? (
            <CAlert color="warning">
              Thiếu liên kết đặt lại mật khẩu hợp lệ. Hãy yêu cầu liên kết mới.
            </CAlert>
          ) : (
            <CForm onSubmit={submit}>
              <CFormInput
                className="mb-3"
                id="reset-password"
                label="Mật khẩu mới"
                type="password"
                minLength={8}
                maxLength={72}
                required
                autoComplete="new-password"
                value={password}
                disabled={busy}
                onChange={(e) => setPassword(e.target.value)}
              />
              <CFormInput
                className="mb-3"
                id="reset-confirm"
                label="Xác nhận mật khẩu mới"
                type="password"
                required
                autoComplete="new-password"
                value={confirm}
                disabled={busy}
                onChange={(e) => setConfirm(e.target.value)}
              />
              <CButton type="submit" color="primary" disabled={busy}>
                {busy ? 'Đang lưu…' : 'Đặt mật khẩu mới'}
              </CButton>
            </CForm>
          )}
          <div className="mt-3">
            <Link to="/authentication/login">Về đăng nhập</Link> ·{' '}
            <Link to="/authentication/forgot-password">Yêu cầu liên kết mới</Link>
          </div>
        </CCardBody>
      </CCard>
    </CContainer>
  )
}
