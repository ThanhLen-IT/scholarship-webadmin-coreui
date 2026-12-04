import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CForm,
  CFormInput,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
} from '@coreui/react'
import { api, query } from '../../services/api'
import { Feedback, Pager, useRemote, date } from './shared'

const labels = {
  active: 'Hoạt động',
  suspended: 'Đã khóa',
  closed: 'Đã đóng tài khoản',
  pending: 'Chờ duyệt',
  published: 'Công khai',
  hidden: 'Đã ẩn',
}
const userStatus = (u) => (u.closed_at ? 'closed' : u.is_active ? 'active' : 'suspended')

function History({ kind, id }) {
  const remote = useRemote(
    `/admin/moderation/audit?${query({ target_type: kind === 'users' ? 'user' : 'post', target_id: id, limit: 20 })}`,
  )
  return (
    <section className="mt-4">
      <h4 className="h6">Lịch sử xử lý gần nhất</h4>
      <Feedback remote={remote} />
      {remote.data?.data.map((a) => (
        <div key={a.id} className="border-top py-2">
          <div className="small text-body-secondary">
            {date(a.created_at)} · Admin #{a.admin_id}
          </div>
          <div>
            {labels[a.before_status]} → {labels[a.after_status]}
          </div>
          <div className="text-break" style={{ whiteSpace: 'pre-wrap' }}>
            {a.reason}
          </div>
        </div>
      ))}
      {remote.data?.data.length === 0 && <p>Chưa có thao tác.</p>}
    </section>
  )
}
History.propTypes = { kind: PropTypes.string.isRequired, id: PropTypes.number.isRequired }

function PostImage({ url }) {
  const [src, setSrc] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl
    const local = /^\/api\/posts\/images\/[a-f0-9-]{36}\.webp$/i.test(url || '')
    if (!local) {
      return () => controller.abort()
    }
    api(url.slice(4), { binary: true, signal: controller.signal })
      .then((blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message)
      })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])
  const displayed = src || (/^https?:\/\//i.test(url || '') ? url : '')
  return (
    <div className="my-3">
      {error && <CAlert color="warning">Không tải được ảnh: {error}</CAlert>}
      {displayed && (
        <img src={displayed} alt="Ảnh đính kèm bài viết" className="img-fluid rounded" />
      )}
    </div>
  )
}
PostImage.propTypes = { url: PropTypes.string }

function Details({ kind, item, onClose, onSaved }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const users = kind === 'users'
  const status = users ? userStatus(item) : item.moderation_status
  const protectedUser = users && (item.role === 'admin' || item.closed_at)
  async function submit(action) {
    if (busy || !reason.trim()) return
    setBusy(true)
    setError('')
    try {
      await api(`/admin/${kind}/${item.id}/${users ? 'status' : 'moderation'}`, {
        method: 'PATCH',
        body: users
          ? {
              is_active: action === 'active',
              expected_active: item.is_active,
              reason: reason.trim(),
            }
          : { status: action, expected_status: status, reason: reason.trim() },
      })
      onSaved()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  return (
    <CModal
      visible
      backdrop="static"
      scrollable
      keyboard={!busy}
      onClose={() => !busy && onClose()}
      aria-labelledby="moderation-title"
    >
      <CModalHeader closeButton={!busy}>
        <CModalTitle id="moderation-title">
          {users ? 'Tài khoản' : 'Bài cộng đồng'} #{item.id}
        </CModalTitle>
      </CModalHeader>
      <CModalBody>
        {error && (
          <CAlert color="danger" role="alert">
            {error}
          </CAlert>
        )}
        <h3 className="h5 text-break">{users ? item.full_name : item.title}</h3>
        <p>
          {users
            ? `${item.email} · ${item.role}`
            : `${item.author_name} · @${item.author_username || 'chưa có username'}`}
        </p>
        {users && <p>@{item.username || 'chưa có username'}</p>}
        <p>
          Trạng thái: <strong>{labels[status]}</strong>
        </p>
        {!users && (
          <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>
            {item.content}
          </p>
        )}
        {!users && item.image_url && <PostImage key={item.image_url} url={item.image_url} />}
        {(item.suspension_reason || item.moderation_reason) && (
          <p className="text-break">
            Lý do gần nhất: {item.suspension_reason || item.moderation_reason}
          </p>
        )}
        {protectedUser ? (
          <CAlert color="info">
            {item.closed_at
              ? 'Tài khoản đã đóng không thể mở lại.'
              : 'Tài khoản quản trị được bảo vệ khỏi thao tác khóa tại đây.'}
          </CAlert>
        ) : (
          <>
            {users && (
              <CAlert color="warning">
                Khóa sẽ kết thúc các phiên đăng nhập và ngăn tài khoản truy cập. Mở khóa yêu cầu
                người dùng đăng nhập lại.
              </CAlert>
            )}
            {!users && !item.author_active && (
              <CAlert color="warning">Tác giả không hoạt động; chưa thể công khai bài.</CAlert>
            )}
            <CFormTextarea
              id="moderation-reason"
              label="Lý do xử lý"
              rows={3}
              required
              maxLength={1000}
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
              text="Ghi lý do trước khi xác nhận. Thao tác được lưu vào lịch sử."
            />
          </>
        )}
        <History kind={kind} id={item.id} />
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" variant="outline" disabled={busy} onClick={onClose}>
          Đóng
        </CButton>
        {!protectedUser &&
          (users ? (
            <CButton
              color={item.is_active ? 'danger' : 'success'}
              disabled={busy || !reason.trim()}
              onClick={() => submit(item.is_active ? 'suspended' : 'active')}
            >
              {busy ? 'Đang lưu…' : item.is_active ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa'}
            </CButton>
          ) : (
            <>
              {status !== 'hidden' && (
                <CButton
                  color="danger"
                  disabled={busy || !reason.trim()}
                  onClick={() => submit('hidden')}
                >
                  Ẩn / từ chối bài
                </CButton>
              )}
              {status !== 'published' && (
                <CButton
                  color="success"
                  disabled={busy || !reason.trim() || !item.author_active}
                  onClick={() => submit('published')}
                >
                  Duyệt và công khai bài
                </CButton>
              )}
            </>
          ))}
      </CModalFooter>
    </CModal>
  )
}
Details.propTypes = {
  kind: PropTypes.string.isRequired,
  item: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
}

function Results({ kind, filters, page, onPage, onSelect }) {
  const remote = useRemote(`/admin/${kind}?${query({ ...filters, page, limit: 20 })}`)
  const users = kind === 'users'
  return (
    <>
      <Feedback remote={remote} />
      {remote.data && (
        <>
          <CTable responsive align="middle">
            <CTableHead>
              <CTableRow>
                {[
                  users ? 'Người dùng' : 'Bài viết',
                  users ? 'Email / vai trò' : 'Tác giả',
                  'Trạng thái',
                  'Thời gian tạo',
                  'Thao tác',
                ].map((s) => (
                  <CTableHeaderCell key={s}>{s}</CTableHeaderCell>
                ))}
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {remote.data.data.map((item) => (
                <CTableRow key={item.id}>
                  <CTableDataCell className="text-break">
                    #{item.id} · {users ? item.full_name : item.title}
                    {users && <div className="small">@{item.username || 'chưa có username'}</div>}
                  </CTableDataCell>
                  <CTableDataCell className="text-break">
                    {users
                      ? `${item.email} · ${item.role}`
                      : `${item.author_name} · @${item.author_username || 'chưa có username'}`}
                  </CTableDataCell>
                  <CTableDataCell>
                    {labels[users ? userStatus(item) : item.moderation_status]}
                  </CTableDataCell>
                  <CTableDataCell>{date(item.created_at)}</CTableDataCell>
                  <CTableDataCell>
                    <CButton
                      size="sm"
                      color="primary"
                      variant="outline"
                      onClick={() => onSelect(item)}
                    >
                      Xem / xử lý
                    </CButton>
                  </CTableDataCell>
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>
          {remote.data.data.length === 0 && <p>Không có bản ghi phù hợp.</p>}
          <Pager page={page} limit={20} total={remote.data.total} onChange={onPage} />
        </>
      )}
    </>
  )
}
Results.propTypes = {
  kind: PropTypes.string.isRequired,
  filters: PropTypes.object.isRequired,
  page: PropTypes.number.isRequired,
  onPage: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
}

export default function Moderation({ kind }) {
  const users = kind === 'users'
  const initial = { search: '', status: users ? '' : 'pending', role: '' }
  const [draft, setDraft] = useState(initial),
    [filters, setFilters] = useState(initial)
  const [page, setPage] = useState(1),
    [revision, setRevision] = useState(0)
  const [item, setItem] = useState(null),
    [message, setMessage] = useState('')
  return (
    <>
      <h2>{users ? 'Quản lý tài khoản người dùng' : 'Kiểm duyệt cộng đồng'}</h2>
      {message && (
        <CAlert color="success" role="status">
          {message}
        </CAlert>
      )}
      {!users && (
        <CAlert color="info">
          Bài mới chờ duyệt trước khi xuất hiện trong cộng đồng. Bài đã công khai có thể ẩn và khôi
          phục; lịch sử được giữ.
        </CAlert>
      )}
      <CCard>
        <CCardBody>
          <CForm
            className="d-flex gap-3 flex-wrap align-items-end mb-3"
            onSubmit={(e) => {
              e.preventDefault()
              setFilters(draft)
              setPage(1)
            }}
          >
            <CFormInput
              id="moderation-search"
              label={users ? 'Tên, email hoặc username' : 'Tiêu đề, nội dung hoặc username'}
              maxLength={150}
              value={draft.search}
              onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            />
            <CFormSelect
              id="moderation-status"
              label="Trạng thái"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
            >
              <option value="">Tất cả</option>
              {(users ? ['active', 'suspended', 'closed'] : ['pending', 'published', 'hidden']).map(
                (s) => (
                  <option key={s} value={s}>
                    {labels[s]}
                  </option>
                ),
              )}
            </CFormSelect>
            {users && (
              <CFormSelect
                id="moderation-role"
                label="Vai trò"
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value })}
              >
                <option value="">Tất cả</option>
                <option value="user">Mentee</option>
                <option value="mentor">Mentor</option>
                <option value="admin">Admin</option>
              </CFormSelect>
            )}
            <CButton color="primary" type="submit">
              Tìm kiếm / lọc
            </CButton>
            <CButton color="secondary" variant="outline" onClick={() => setRevision((v) => v + 1)}>
              Làm mới
            </CButton>
          </CForm>
          <Results
            key={`${JSON.stringify(filters)}:${page}:${revision}`}
            kind={kind}
            filters={users ? filters : { search: filters.search, status: filters.status }}
            page={page}
            onPage={setPage}
            onSelect={(value) => {
              setMessage('')
              setItem(value)
            }}
          />
        </CCardBody>
      </CCard>
      {item && (
        <Details
          key={item.id}
          kind={kind}
          item={item}
          onClose={() => setItem(null)}
          onSaved={() => {
            setItem(null)
            setMessage('Đã lưu thao tác và lịch sử xử lý.')
            setPage(1)
            setRevision((v) => v + 1)
          }}
        />
      )}
    </>
  )
}
Moderation.propTypes = { kind: PropTypes.oneOf(['users', 'posts']).isRequired }
