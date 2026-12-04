import { majorLabel } from '../../utils/scholarshipMajors'
import { useState } from 'react'
import PropTypes from 'prop-types'
import {
  CAlert,
  CBadge,
  CButton,
  CFormCheck,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { api } from '../../services/api'
import { Feedback, useRemote } from './shared'

export const aiLabels = {
  queued: 'AI: Đang chờ',
  running: 'AI: Đang phân tích',
  completed: 'AI: Có kết quả',
  failed: 'AI: Cần thử lại',
  applied: 'AI: Đã áp dụng',
  stale: 'AI: Cần phân tích lại',
}
const fieldLabels = {
  title: 'Tên học bổng',
  organization: 'Tổ chức',
  country: 'Quốc gia đến học',
  continent: 'Châu lục',
  type: 'Loại tài trợ',
  deadline: 'Hạn nộp',
  study_levels: 'Bậc học',
  majors: 'Ngành học',
  description: 'Mô tả',
  requirements: 'Điều kiện',
  benefits: 'Quyền lợi',
  official_url: 'Trang chính thức học bổng',
  scholarship_cycle: 'Đợt/năm học bổng',
}
const errorMessages = {
  AI_RATE_LIMIT: 'Dịch vụ AI đang giới hạn lượt gọi. Hãy thử lại sau.',
  AI_PROVIDER_ERROR: 'Không gọi được AI. Kiểm tra cấu hình và hạn mức trên backend.',
  AI_PROVIDER_UNAVAILABLE: 'Dịch vụ AI không phản hồi hoặc quá thời gian chờ.',
  AI_INVALID_OUTPUT: 'AI trả kết quả không hợp lệ. Có thể yêu cầu phân tích lại.',
  AI_INCOMPLETE_OUTPUT: 'AI chưa trả đầy đủ kết quả. Có thể yêu cầu phân tích lại.',
  AI_INTERRUPTED: 'Lượt phân tích bị gián đoạn. Có thể yêu cầu phân tích lại.',
}
const display = (value, field) =>
  Array.isArray(value)
    ? (field === 'majors' ? value.map(majorLabel) : value).join(', ') || 'Chưa có'
    : value || 'Chưa có'

function ReviewResult({ review, disabled, onApply }) {
  const [selected, setSelected] = useState([])
  const result = review.result
  if (!result) return null
  const candidates = result.proposals.filter((item) => item.applicable && item.changed)
  const canApply = review.status === 'completed' && !disabled
  return (
    <>
      <p className="mt-3 mb-2">
        {result.classification === 'scholarship'
          ? 'AI nhận diện đây là thông báo học bổng.'
          : result.classification === 'not_scholarship'
            ? 'AI nhận diện bài này không phải thông báo học bổng. Cần kiểm tra trước khi duyệt.'
            : 'AI chưa xác định rõ đây là thông báo học bổng.'}
      </p>
      {result.missing_fields.length > 0 && (
        <CAlert color="warning">
          Thông tin còn thiếu: {result.missing_fields.map((f) => fieldLabels[f] || f).join(', ')}.
        </CAlert>
      )}
      {result.warnings.length > 0 && (
        <CAlert color="warning">
          <ul className="mb-0">
            {result.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </CAlert>
      )}
      {review.status === 'completed' && candidates.length > 0 && (
        <CFormCheck
          id="ai-select-all"
          className="mb-3"
          label={`Chọn tất cả ${candidates.length} đề xuất có thể áp dụng`}
          disabled={!canApply}
          checked={candidates.every((item) => selected.includes(item.field))}
          onChange={(event) =>
            setSelected(event.target.checked ? candidates.map((item) => item.field) : [])
          }
        />
      )}
      <CTable responsive bordered small>
        <CTableHead>
          <CTableRow>
            {['Chọn', 'Trường', 'Hiện tại', 'AI đề xuất', 'Dẫn chứng / cần kiểm tra'].map(
              (label) => (
                <CTableHeaderCell key={label}>{label}</CTableHeaderCell>
              ),
            )}
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {result.proposals.map((item) => (
            <CTableRow key={item.field} color={item.issue ? 'warning' : undefined}>
              <CTableDataCell>
                <CFormCheck
                  id={`ai-select-${item.field}`}
                  aria-label={`Áp dụng ${fieldLabels[item.field] || item.field}`}
                  checked={selected.includes(item.field)}
                  disabled={!canApply || !item.applicable || !item.changed}
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked
                        ? [...current, item.field]
                        : current.filter((field) => field !== item.field),
                    )
                  }
                />
              </CTableDataCell>
              <CTableDataCell>{fieldLabels[item.field] || item.field}</CTableDataCell>
              <CTableDataCell className="text-break" style={{ minWidth: 150, maxWidth: 260 }}>
                {display(item.current_value, item.field)}
              </CTableDataCell>
              <CTableDataCell className="text-break" style={{ minWidth: 150, maxWidth: 260 }}>
                {display(item.value, item.field)}
                {!item.changed && <div className="small text-body-secondary">Không thay đổi</div>}
              </CTableDataCell>
              <CTableDataCell className="text-break" style={{ minWidth: 220, maxWidth: 380 }}>
                <blockquote
                  className="small mb-1"
                  style={{ maxHeight: 160, overflowY: 'auto', overflowWrap: 'anywhere' }}
                >
                  {item.evidence}
                </blockquote>
                {item.issue && <div className="text-danger small">{item.issue}</div>}
              </CTableDataCell>
            </CTableRow>
          ))}
        </CTableBody>
      </CTable>
      {!result.proposals.length && <p>Chưa có trường nào đủ thông tin để đề xuất.</p>}
      {review.status === 'completed' && (
        <CButton
          type="button"
          color="primary"
          disabled={!canApply || !selected.length}
          onClick={() => onApply(selected)}
        >
          Áp dụng {selected.length} trường đã chọn
        </CButton>
      )}
    </>
  )
}
ReviewResult.propTypes = {
  review: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  onApply: PropTypes.func.isRequired,
}

export default function ScholarshipAiReview({
  scholarshipId,
  pending,
  hasUnsavedChanges,
  busy,
  onBusyChange,
  onApplied,
}) {
  const remote = useRemote(`/admin/scholarships/${scholarshipId}/ai-review`, 3000)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const review = remote.data?.data
  const working = review?.status === 'queued' || review?.status === 'running'
  async function request() {
    onBusyChange(true)
    setError('')
    setMessage('')
    try {
      const response = await api(`/admin/scholarships/${scholarshipId}/ai-review`, {
        method: 'POST',
      })
      setMessage(response.message)
      remote.reload()
    } catch (err) {
      setError(err.message)
    } finally {
      onBusyChange(false)
    }
  }
  async function apply(fields) {
    onBusyChange(true)
    setError('')
    setMessage('')
    try {
      const response = await api(`/admin/scholarships/${scholarshipId}/ai-review/apply`, {
        method: 'POST',
        body: { review_id: review.id, fields },
      })
      onApplied(response.data)
      setMessage(response.message)
      remote.reload()
    } catch (err) {
      setError(err.message)
    } finally {
      onBusyChange(false)
    }
  }
  return (
    <section className="border rounded p-3 mb-4" aria-labelledby="scholarship-ai-title">
      <div className="d-flex justify-content-between gap-3 flex-wrap align-items-center mb-2">
        <h3 id="scholarship-ai-title" className="h5 mb-0">
          AI hỗ trợ kiểm duyệt
        </h3>
        <CButton
          type="button"
          color="info"
          variant="outline"
          disabled={busy || working || !pending || hasUnsavedChanges}
          onClick={request}
        >
          {working ? 'Đang xử lý…' : 'Phân tích bằng AI'}
        </CButton>
      </div>
      <p className="small text-body-secondary">
        Đọc nội dung nguồn, đề xuất thông tin và chỉ ra phần còn thiếu. Chọn các trường muốn áp
        dụng; học bổng vẫn ở trạng thái chờ duyệt.
      </p>
      {hasUnsavedChanges && (
        <CAlert color="warning">Lưu các chỉnh sửa trên form trước khi dùng kết quả AI.</CAlert>
      )}
      {!pending && <p>Chức năng phân tích và áp dụng AI dành cho học bổng đang chờ duyệt.</p>}
      {error && <CAlert color="danger">{error}</CAlert>}
      {message && <CAlert color="success">{message}</CAlert>}
      <Feedback remote={remote} />
      {review && (
        <>
          <CBadge color={review.status === 'failed' ? 'danger' : 'info'}>
            {aiLabels[review.status] || review.status}
          </CBadge>
          {working && <CSpinner size="sm" className="ms-2" />}
          {review.status === 'stale' && (
            <CAlert color="warning" className="mt-3">
              Học bổng đã thay đổi từ lúc phân tích. Phân tích lại để nhận đề xuất mới.
            </CAlert>
          )}
          {review.status === 'failed' && (
            <CAlert color="danger" className="mt-3">
              {errorMessages[review.error_code] || 'Không phân tích được bài này. Hãy thử lại.'}
            </CAlert>
          )}
          <ReviewResult
            key={review.id}
            review={review}
            disabled={busy || hasUnsavedChanges || !pending}
            onApply={apply}
          />
        </>
      )}
    </section>
  )
}
ScholarshipAiReview.propTypes = {
  scholarshipId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  pending: PropTypes.bool,
  hasUnsavedChanges: PropTypes.bool,
  busy: PropTypes.bool,
  onBusyChange: PropTypes.func.isRequired,
  onApplied: PropTypes.func.isRequired,
}
