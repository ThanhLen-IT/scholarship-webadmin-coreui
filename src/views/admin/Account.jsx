import { useState } from 'react'
import { CAlert, CButton, CCard, CCardBody, CCol, CForm, CFormInput, CRow } from '@coreui/react'
import { useAuth } from '../../auth/AuthContext'
import { api } from '../../services/api'
import UnsavedChanges from './UnsavedChanges'
const profile = (user) => ({ full_name: user.full_name || '', username: user.username || '' })
export default function Account() {
  const { user, refreshUser, logout } = useAuth()
  const [form, setForm] = useState(() => profile(user)),
    [original, setOriginal] = useState(() => profile(user))
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' }),
    [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState('')
  const dirty =
    JSON.stringify(form) !== JSON.stringify(original) ||
    Object.values(passwords).some(Boolean) ||
    !!file
  const profileDirty = JSON.stringify(form) !== JSON.stringify(original)
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await api('/users/profile', {
        method: 'PUT',
        body: { full_name: form.full_name, username: form.username || null },
      })
      setForm(profile(response.data))
      setOriginal(profile(response.data))
      await refreshUser()
      setMessage('Đã cập nhật thông tin tài khoản.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function upload(event) {
    event.preventDefault()
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh tối đa 5 MB.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const body = new FormData()
      body.append('avatar', file)
      await api('/users/avatar', { method: 'POST', body, timeoutMs: 60000 })
      await refreshUser()
      setFile(null)
      event.target.reset()
      setMessage('Đã cập nhật ảnh đại diện.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function changePassword(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (passwords.next !== passwords.confirm) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    setBusy(true)
    try {
      const response = await api('/auth/change-password', {
        method: 'POST',
        body: { current_password: passwords.current, new_password: passwords.next },
      })
      setPasswords({ current: '', next: '', confirm: '' })
      logout(response.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <UnsavedChanges dirty={dirty} />
      <h2>Tài khoản của tôi</h2>
      {message && <CAlert color="success">{message}</CAlert>}
      {error && <CAlert color="danger">{error}</CAlert>}
      <CRow className="g-4">
        <CCol lg={7}>
          <CCard>
            <CCardBody>
              <h3 className="h5">Thông tin tài khoản</h3>
              <CForm onSubmit={save}>
                <fieldset disabled={busy}>
                  <CFormInput
                    className="mb-3"
                    id="account-email"
                    label="Email"
                    value={user.email || ''}
                    readOnly
                  />
                  <CFormInput
                    className="mb-3"
                    id="account-role"
                    label="Vai trò"
                    value="Quản trị viên"
                    readOnly
                  />
                  <CFormInput
                    className="mb-3"
                    id="account-name"
                    label="Họ tên"
                    value={form.full_name}
                    maxLength={100}
                    required
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                  <CFormInput
                    className="mb-3"
                    id="account-username"
                    label="Username (@tên tài khoản)"
                    value={form.username}
                    pattern="@?[A-Za-z0-9_]{3,30}"
                    maxLength={31}
                    autoComplete="username"
                    placeholder="@len123"
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    text="3–30 chữ cái không dấu, số hoặc gạch dưới. Có thể nhập @len123; dùng để đăng nhập, tìm kiếm và nhắc tên."
                  />
                  <CButton type="submit" color="primary" disabled={busy || !profileDirty}>
                    Lưu thông tin
                  </CButton>
                </fieldset>
              </CForm>
              <hr />
              <h3 className="h5">Ảnh đại diện</h3>
              {user.avatar_url && (
                <img
                  src={user.avatar_url}
                  alt="Ảnh đại diện hiện tại"
                  width={96}
                  height={96}
                  className="rounded mb-3"
                />
              )}
              <CForm onSubmit={upload}>
                <CFormInput
                  id="account-avatar"
                  label="Chọn ảnh JPEG, PNG hoặc WebP (tối đa 5 MB)"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <CButton className="mt-3" type="submit" color="secondary" disabled={busy || !file}>
                  Cập nhật ảnh
                </CButton>
              </CForm>
            </CCardBody>
          </CCard>
        </CCol>
        <CCol lg={5}>
          <CCard>
            <CCardBody>
              <h3 className="h5">Đổi mật khẩu</h3>
              <p className="small text-body-secondary">
                Sau khi đổi, các phiên đăng nhập cũ sẽ kết thúc. Lưu thông tin và ảnh đang sửa trước
                khi đổi mật khẩu.
              </p>
              <CForm onSubmit={changePassword}>
                <fieldset disabled={busy || profileDirty || !!file}>
                  {Object.entries({
                    current: 'Mật khẩu hiện tại',
                    next: 'Mật khẩu mới',
                    confirm: 'Xác nhận mật khẩu mới',
                  }).map(([key, label]) => (
                    <CFormInput
                      key={key}
                      className="mb-3"
                      id={`account-password-${key}`}
                      label={label}
                      type="password"
                      required
                      minLength={key === 'current' ? undefined : 8}
                      maxLength={72}
                      autoComplete={key === 'current' ? 'current-password' : 'new-password'}
                      value={passwords[key]}
                      onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })}
                    />
                  ))}
                  <CButton type="submit" color="primary" disabled={busy}>
                    Đổi mật khẩu
                  </CButton>
                </fieldset>
              </CForm>
            </CCardBody>
          </CCard>
        </CCol>
      </CRow>
    </>
  )
}
