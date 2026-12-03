import { useState } from 'react'
import PropTypes from 'prop-types'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
} from '@coreui/react'
import { api } from '../../services/api'
import { useRemote } from './shared'

export default function ScholarshipCleanup({ onDeleted }) {
  const sources = useRemote('/admin/crawler/sources')
  const [source, setSource] = useState('')
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const names = [...new Set((sources.data?.data || []).map((item) => item.sourceName))]
  async function inspect() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const r = await api('/admin/scholarships/cleanup/preview', {
        method: 'POST',
        body: { source_name: source || null },
      })
      setPreview(r.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function remove() {
    if (!preview || !preview.eligible_count) return
    setBusy(true)
    setError('')
    try {
      const r = await api('/admin/scholarships/cleanup/execute', {
        method: 'POST',
        timeoutMs: 60000,
        body: { preview_id: preview.preview_id, confirm_count: preview.eligible_count },
      })
      setMessage(
        `Đã xóa ${r.data.deleted_count} bài chưa duyệt. Giữ lại ${r.data.skipped_count} bài vừa thay đổi hoặc đang được xử lý.`,
      )
      setPreview(null)
      onDeleted()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <CCard className="mb-4">
        <CCardBody>
          <h4>Dọn bài crawl chưa duyệt</h4>
          <p>
            Áp dụng trên mọi trang của nguồn đã chọn. Chỉ xóa bài do crawler tạo và chưa duyệt; giữ
            bài nhập tay, đã duyệt, có dữ liệu liên quan hoặc AI đang phân tích. Bài mới chỉ đang
            chờ AI sẽ được hủy khỏi hàng đợi khi xóa.
          </p>
          <div className="d-flex gap-3 align-items-end flex-wrap">
            <CFormSelect
              id="cleanup-source"
              label="Nguồn cần dọn"
              style={{ maxWidth: 300 }}
              value={source}
              disabled={busy || sources.loading || !!sources.error}
              onChange={(event) => {
                setSource(event.target.value)
                setPreview(null)
                setError('')
                setMessage('')
              }}
            >
              <option value="">Tất cả nguồn crawl</option>
              {names.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </CFormSelect>
            <CButton
              color="danger"
              variant="outline"
              disabled={busy || sources.loading || !!sources.error}
              onClick={inspect}
            >
              {busy && !preview ? 'Đang kiểm tra…' : 'Xóa bài crawl chưa duyệt'}
            </CButton>
          </div>
          {sources.error && (
            <CAlert color="danger" className="mt-3">
              {sources.error}{' '}
              <CButton size="sm" color="danger" variant="outline" onClick={sources.reload}>
                Thử lại
              </CButton>
            </CAlert>
          )}
          {error && !preview && (
            <CAlert color="danger" className="mt-3">
              {error}
            </CAlert>
          )}
          {message && (
            <CAlert color="success" className="mt-3">
              {message}
            </CAlert>
          )}
        </CCardBody>
      </CCard>
      <CModal
        visible={!!preview}
        onClose={() => !busy && setPreview(null)}
        backdrop="static"
        aria-labelledby="cleanup-title"
      >
        <CModalHeader closeButton={!busy}>
          <CModalTitle id="cleanup-title">Xác nhận dọn bài chưa duyệt</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          <p>
            Nguồn: <strong>{preview?.source_name || 'Tất cả nguồn crawl'}</strong>
          </p>
          <p>
            Sẽ xóa vĩnh viễn <strong>{preview?.eligible_count || 0} bài</strong> đủ điều kiện trên
            mọi trang. Thao tác này không thể hoàn tác.
          </p>
          <p>
            Giữ lại: {preview?.related_count || 0} bài có dữ liệu liên quan;{' '}
            {preview?.active_ai_count || 0} bài có AI đang phân tích.
          </p>
          {!!preview?.legacy_pending_count && (
            <CAlert color="warning">
              Có {preview.legacy_pending_count} bài cũ chưa xác định được nguồn tạo. Các bài này
              được giữ lại để tránh xóa nhầm bài nhập tay; có thể kiểm tra và xóa từng bài.
            </CAlert>
          )}
          <p>
            Bản xác nhận có hiệu lực 10 phút. Bài mới crawl sau khi xem trước và bài vừa được duyệt
            sẽ được giữ lại.
          </p>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={busy} onClick={() => setPreview(null)}>
            Hủy
          </CButton>
          <CButton color="secondary" variant="outline" disabled={busy} onClick={inspect}>
            Kiểm tra lại
          </CButton>
          <CButton color="danger" disabled={busy || !preview?.eligible_count} onClick={remove}>
            {busy ? 'Đang xóa…' : `Xóa ${preview?.eligible_count || 0} bài chưa duyệt`}
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}
ScholarshipCleanup.propTypes = { onDeleted: PropTypes.func.isRequired }
