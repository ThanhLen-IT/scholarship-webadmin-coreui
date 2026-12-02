import { useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { api } from '../../services/api'
import { date, Feedback, labels, Pager, Status, useRemote } from './shared'

export default function MentoringOutcomes() {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const remote = useRemote(
    `/admin/mentoring/outcome-submissions?status=${status}&page=${page}&limit=20`,
  )
  const [dialog, setDialog] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const outcome = (value) => (value === 'awarded' ? 'Đạt học bổng' : 'Không đạt học bổng')

  async function evidence(item) {
    setBusy(true)
    setError('')
    try {
      const blob = await api(`/admin/mentoring/outcome-submissions/${item.id}/evidence`, {
        binary: true,
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `scholarship-outcome-${item.application_id}-${item.id}.pdf`
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function decide() {
    if (dialog.decision === 'rejected' && !note.trim()) {
      setError('Vui lòng ghi lý do từ chối để mentee bổ sung minh chứng.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await api(`/admin/mentoring/outcome-submissions/${dialog.item.id}/review`, {
        method: 'PATCH',
        body: { decision: dialog.decision, note: note.trim() || null },
      })
      setMessage(result.message)
      setDialog(null)
      remote.reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <h2>Xác nhận kết quả học bổng</h2>
      <p className="text-body-secondary">
        Kiểm tra minh chứng của mentee sau khi hoàn thành mentoring. Kết quả chỉ được tính vào tỷ lệ
        thành công của mentor sau khi duyệt.
      </p>
      {error && !dialog && <CAlert color="danger">{error}</CAlert>}
      {message && <CAlert color="success">{message}</CAlert>}
      <CCard>
        <CCardBody>
          <div className="d-flex gap-3 mb-3 align-items-end">
            <CFormSelect
              id="outcome-status"
              label="Trạng thái minh chứng"
              style={{ maxWidth: 300 }}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
            >
              {['pending', 'approved', 'rejected', 'all'].map((s) => (
                <option key={s} value={s}>
                  {labels[s] || 'Tất cả'}
                </option>
              ))}
            </CFormSelect>
            <CButton color="secondary" variant="outline" onClick={remote.reload} disabled={busy}>
              Làm mới
            </CButton>
          </div>
          <Feedback remote={remote} />
          {remote.data && (
            <>
              <CTable responsive hover>
                <CTableHead>
                  <CTableRow>
                    {['Hồ sơ mentoring', 'Kết quả mentee báo cáo', 'Xét duyệt', 'Thao tác'].map(
                      (v) => (
                        <CTableHeaderCell key={v}>{v}</CTableHeaderCell>
                      ),
                    )}
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {remote.data.data.map((item) => (
                    <CTableRow key={item.id}>
                      <CTableDataCell>
                        <strong>
                          {item.scholarship_title || `Học bổng #${item.scholarship_id}`}
                        </strong>
                        <div>
                          Hồ sơ #{item.application_id} · Mentee: {item.mentee_name}{' '}
                          {item.mentee_username && `(@${item.mentee_username})`}
                        </div>
                        <div>
                          Mentor: {item.mentor_name}{' '}
                          {item.mentor_username && `(@${item.mentor_username})`}
                        </div>
                        <div className="small">
                          Hoàn thành mentoring: {date(item.mentoring_completed_at)}
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <strong>{outcome(item.outcome)}</strong>
                        <p className="text-break">{item.note || 'Không có ghi chú.'}</p>
                        <div className="small">Gửi: {date(item.created_at)}</div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <Status value={item.status} />
                        {item.reviewed_at && (
                          <div className="small">
                            {item.reviewer_name} · {date(item.reviewed_at)}
                          </div>
                        )}
                        {item.review_note && <div className="text-break">{item.review_note}</div>}
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex gap-2 flex-wrap">
                          <CButton
                            size="sm"
                            color="primary"
                            variant="outline"
                            disabled={busy}
                            onClick={() => evidence(item)}
                          >
                            Tải minh chứng PDF
                          </CButton>
                          {item.status === 'pending' &&
                            ['approved', 'rejected'].map((decision) => (
                              <CButton
                                key={decision}
                                size="sm"
                                color={decision === 'approved' ? 'success' : 'danger'}
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                  setDialog({ item, decision })
                                  setNote('')
                                  setError('')
                                }}
                              >
                                {decision === 'approved' ? 'Duyệt kết quả' : 'Từ chối minh chứng'}
                              </CButton>
                            ))}
                        </div>
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
              {!remote.data.data.length && (
                <p className="text-center py-4">Không có minh chứng phù hợp.</p>
              )}
              <Pager page={page} total={remote.data.total} onChange={setPage} disabled={busy} />
            </>
          )}
        </CCardBody>
      </CCard>
      <CModal
        visible={!!dialog}
        onClose={() => !busy && setDialog(null)}
        backdrop="static"
        aria-labelledby="outcome-decision-title"
      >
        <CModalHeader closeButton={!busy}>
          <CModalTitle id="outcome-decision-title">
            {dialog?.decision === 'approved' ? 'Xác nhận kết quả học bổng' : 'Từ chối minh chứng'}
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          <p>
            {dialog?.item.mentee_name} · {dialog?.item.scholarship_title}
          </p>
          <p>
            Kết quả báo cáo: <strong>{outcome(dialog?.item.outcome)}</strong>
          </p>
          {dialog?.decision === 'approved' && (
            <p>
              Sau khi kiểm tra PDF, xác nhận sẽ cập nhật kết quả và xếp hạng mentor. Kết quả đã xác
              nhận không thể duyệt lại.
            </p>
          )}
          <CFormTextarea
            id="outcome-review-note"
            label={
              dialog?.decision === 'rejected' ? 'Lý do từ chối (bắt buộc)' : 'Ghi chú xét duyệt'
            }
            maxLength={2000}
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={busy} onClick={() => setDialog(null)}>
            Hủy
          </CButton>
          <CButton color="primary" disabled={busy} onClick={decide}>
            {busy ? 'Đang xử lý…' : 'Xác nhận'}
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}
