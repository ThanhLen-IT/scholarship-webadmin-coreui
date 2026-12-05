import { majorLabel, parseMajors, majorOptions } from '../../utils/scholarshipMajors'
import taxonomy from '../../data/scholarshipTaxonomy.json'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CForm,
  CFormCheck,
  CFormInput,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CRow,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { api, query } from '../../services/api'
import { Feedback, labels, Pager, Status, useRemote } from './shared'
import ScholarshipAiReview, { aiLabels } from './ScholarshipAiReview'
import UnsavedChanges, { DiscardDialog } from './UnsavedChanges'
import ScholarshipHtmlPreview from './ScholarshipHtmlPreview'
import AiBatchProgress from './AiBatchProgress'
import ScholarshipDuplicateCheck from './ScholarshipDuplicateCheck'
import ScholarshipCleanup from './ScholarshipCleanup'
const levels = {
  bachelor: 'Cử nhân',
  master: 'Thạc sĩ',
  doctoral: 'Tiến sĩ',
  all: 'Tất cả bậc học',
  other: 'Khác',
  unknown: 'Chưa xác định',
}
const fields = {
  title: 'Tên học bổng',
  organization: 'Tổ chức',
  country: 'Quốc gia đến học',
  continent: 'Châu lục',
  type: 'Mức tài trợ',
  program_type: 'Chương trình',
  deadline: 'Hạn nộp',
  official_url: 'Trang chính thức học bổng',
  scholarship_cycle: 'Đợt/năm học bổng',
  image_url: 'URL ảnh',
  source_name: 'Tên nguồn',
  source_url: 'URL nguồn',
}
const textFields = {
  description: 'Mô tả',
  requirements: 'Điều kiện',
  benefits: 'Quyền lợi',
  content_html: 'Nội dung HTML',
}
const empty = () => ({
  ...Object.fromEntries([...Object.keys(fields), ...Object.keys(textFields)].map((k) => [k, ''])),
  majors: '',
  home_featured_order: '',
  study_levels: ['unknown'],
})
const toEditor = (item) => ({
  ...empty(),
  ...item,
  deadline: item.deadline?.slice(0, 10) || '',
  home_featured_order: item.home_featured_order == null ? '' : String(item.home_featured_order),
  majors: Array.isArray(item.majors) ? item.majors.map(majorLabel).join('\n') : '',
  study_levels: item.study_levels || ['unknown'],
})
export default function Scholarships() {
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    search: '',
    status: ['pending', 'published', 'rejected', 'archived'].includes(searchParams.get('status'))
      ? searchParams.get('status')
      : '',
    country: '',
    type: '',
    program_type: '',
    source_name: '',
    major: '',
    study_level: '',
    deadline_from: '',
    deadline_to: '',
    ai_filter: '',
    home_featured: '',
    availability: 'all',
    sort: 'newest',
  })
  const [applied, setApplied] = useState(filters)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [batchLimit, setBatchLimit] = useState(200)
  const sources = useRemote('/admin/scholarships/sources')
  const remote = useRemote(`/admin/scholarships?${query({ ...applied, page, limit: pageSize })}`)
  const aiConfig = useRemote('/admin/scholarships/ai/status', 10000)
  const pageIds = remote.data?.data.map((item) => item.id).join(',') || ''
  const aiReviews = useRemote(
    `/admin/scholarships/ai/reviews?${query({ scholarship_ids: pageIds })}`,
    5000,
  )
  const pendingIds =
    remote.data?.data.filter((item) => item.status === 'pending').map((item) => item.id) || []
  const aiByScholarship = new Map(
    (aiReviews.data?.data || []).map((item) => [String(item.scholarship_id), item]),
  )
  const [editor, setEditor] = useState(null)
  const [editorDirty, setEditorDirty] = useState(false)
  const [discardEditor, setDiscardEditor] = useState(false)
  const [navigation, setNavigation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null)
  const [reason, setReason] = useState('')
  async function openEditor(id) {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      const item = id ? (await api(`/admin/scholarships/${id}`)).data : empty()
      setEditor(toEditor(item))
      setEditorDirty(false)
      setNavigation({
        ids: remote.data?.data.map((row) => row.id) || [],
        page,
        filters: applied,
        limit: pageSize,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  function change(key, value) {
    setEditorDirty(true)
    setEditor((current) => ({ ...current, [key]: value }))
  }
  async function analyze(scope) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const filtered = scope === 'filtered'
      const result = await api(`/admin/scholarships/ai/reviews${filtered ? '/batch' : ''}`, {
        method: 'POST',
        timeoutMs: 60000,
        body: filtered
          ? {
              filters: {
                ...applied,
                status: 'pending',
                ai_filter: applied.ai_filter || 'unprocessed',
              },
              limit: batchLimit,
            }
          : { scholarship_ids: pendingIds },
      })
      const skipped = result.data.skipped
      setMessage(
        (result.data.matched === 0
          ? 'Không có bài chờ duyệt khớp bộ lọc AI.'
          : `Đã tiếp nhận ${result.data.reviews.length} bài; ${skipped.length} bài bỏ qua. Kết quả AI phù hợp đã có được dùng lại.`) +
          (skipped.length
            ? ` ${skipped.map((item) => `#${item.scholarship_id}: ${item.reason}`).join(' ')}`
            : ''),
      )
      aiReviews.reload()
      aiConfig.reload()
      if (applied.ai_filter) setPage(1)
      remote.reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  function closeEditor() {
    if (busy) return
    if (editorDirty) setDiscardEditor(true)
    else setEditor(null)
  }
  async function save(event, moveNext = false) {
    event.preventDefault()
    if (!editor.study_levels.length) {
      setError('Chọn ít nhất một bậc học.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    let saved = false
    try {
      const body = Object.fromEntries(
        [...Object.keys(fields), ...Object.keys(textFields)].map((k) => [k, editor[k] || null]),
      )
      body.home_featured_order = editor.home_featured_order
        ? Number(editor.home_featured_order)
        : null
      body.study_levels = editor.study_levels
      body.majors = parseMajors(editor.majors)
      let nextId = null,
        nextNavigation = navigation
      if (moveNext && editor.id && navigation) {
        const index = navigation.ids.indexOf(editor.id)
        nextId = navigation.ids[index + 1] || null
        if (!nextId && index === navigation.ids.length - 1) {
          const response = await api(
            `/admin/scholarships?${query({ ...navigation.filters, page: navigation.page + 1, limit: navigation.limit })}`,
          )
          nextId = response.data[0]?.id || null
          nextNavigation = {
            ...navigation,
            page: navigation.page + 1,
            ids: response.data.map((row) => row.id),
          }
        }
      }
      await api(`/admin/scholarships${editor.id ? `/${editor.id}` : ''}`, {
        method: editor.id ? 'PUT' : 'POST',
        body,
      })
      saved = true
      setEditorDirty(false)
      setMessage('Đã lưu học bổng.')
      remote.reload()
      if (moveNext && nextId) {
        // Close the saved editor first; a failure loading the next record must
        // not leave a stale form that can overwrite the successful save.
        setEditor(null)
        const next = await api(`/admin/scholarships/${nextId}`)
        setEditor(toEditor(next.data))
        setNavigation(nextNavigation)
      } else setEditor(null)
      setMessage(
        moveNext && !nextId ? 'Đã lưu. Bạn đã đến cuối danh sách đã chọn.' : 'Đã lưu học bổng.',
      )
    } catch (err) {
      setError(
        saved
          ? `Đã lưu bài hiện tại nhưng chưa tải được bài tiếp theo: ${err.message}`
          : err.message,
      )
    } finally {
      setBusy(false)
    }
  }
  async function act() {
    if (dialog.action === 'reject' && !reason.trim()) {
      setError('Nhập lý do từ chối.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api(
        `/admin/scholarships/${dialog.item.id}${dialog.action === 'delete' ? '' : `/${dialog.action}`}`,
        {
          method: dialog.action === 'delete' ? 'DELETE' : 'PATCH',
          ...(dialog.action === 'reject' ? { body: { rejection_reason: reason.trim() } } : {}),
        },
      )
      setDialog(null)
      setMessage('Đã cập nhật học bổng.')
      remote.reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  const actions = {
    approve: 'Duyệt và công khai',
    reject: 'Từ chối',
    archive: 'Lưu trữ',
    delete: 'Xóa vĩnh viễn',
  }
  return (
    <>
      <UnsavedChanges dirty={!!editor && editorDirty} />
      <DiscardDialog
        visible={discardEditor}
        onKeep={() => setDiscardEditor(false)}
        onDiscard={() => {
          setDiscardEditor(false)
          setEditorDirty(false)
          setEditor(null)
        }}
      />
      <div className="d-flex justify-content-between mb-3 gap-3">
        <h2>Quản lý học bổng</h2>
        <CButton color="primary" disabled={busy} onClick={() => openEditor()}>
          Thêm học bổng
        </CButton>
      </div>
      {message && <CAlert color="success">{message}</CAlert>}
      {error && !editor && !dialog && <CAlert color="danger">{error}</CAlert>}
      <CCard className="mb-4">
        <CCardBody>
          <div className="d-flex justify-content-between gap-3 flex-wrap align-items-center">
            <div>
              <h3 className="h5">AI hỗ trợ kiểm duyệt học bổng</h3>
              <p className="mb-0 text-body-secondary">
                Phân tích bài chờ duyệt, điền sẵn thông tin và xem các trường cần kiểm tra trong Xem
                / sửa.
              </p>
            </div>
            <div className="d-flex gap-2 flex-wrap align-items-end">
              <CButton
                type="button"
                color="info"
                variant="outline"
                disabled={busy || !pendingIds.length || !aiConfig.data?.data.configured}
                onClick={() => analyze('page')}
              >
                Phân tích {pendingIds.length} bài chờ duyệt trên trang này
              </CButton>
              <CFormSelect
                id="ai-batch-limit"
                label="Số bài AI tối đa/lượt"
                value={batchLimit}
                disabled={busy}
                onChange={(event) => setBatchLimit(Number(event.target.value))}
              >
                {[50, 100, 200, 500].map((count) => (
                  <option key={count} value={count}>
                    {count} bài
                  </option>
                ))}
              </CFormSelect>
              <CButton
                type="button"
                color="info"
                disabled={
                  busy ||
                  !aiConfig.data?.data.configured ||
                  (!!applied.status && applied.status !== 'pending')
                }
                onClick={() => analyze('filtered')}
              >
                Phân tích theo bộ lọc (tối đa {batchLimit} bài)
              </CButton>
            </div>
          </div>
          <p className="small text-body-secondary mt-3 mb-0">
            Mỗi trang đang hiển thị tối đa {pageSize} bài. Phân tích theo bộ lọc lấy bài chờ duyệt
            trên mọi trang, theo bộ lọc đã áp dụng bằng nút Tìm kiếm / lọc.
            {!applied.ai_filter && ' Chưa chọn bộ lọc AI: chỉ lấy bài chưa phân tích.'}
          </p>
          {aiConfig.data && !aiConfig.data.data.configured && (
            <CAlert color="warning" className="mt-3 mb-0">
              Chức năng AI chưa được bật. Cần cấu hình dịch vụ AI trên backend.
            </CAlert>
          )}
          {aiConfig.error && (
            <CAlert color="warning" className="mt-3 mb-0">
              {aiConfig.error}
            </CAlert>
          )}
          {aiConfig.data?.data.configured && (
            <p className="small mt-2 mb-0">
              Hàng đợi: {aiConfig.data.data.counts.queued || 0} · Đang phân tích:{' '}
              {aiConfig.data.data.counts.running || 0}
            </p>
          )}
        </CCardBody>
      </CCard>
      <AiBatchProgress />
      <ScholarshipCleanup
        onDeleted={() => {
          setPage(1)
          remote.reload()
          sources.reload()
          aiReviews.reload()
          aiConfig.reload()
        }}
      />
      <CCard className="mb-4">
        <CCardBody>
          <CForm
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
              setApplied({ ...filters })
            }}
          >
            <CRow className="g-3">
              <CCol md={3}>
                <CFormSelect
                  id="filter-home-featured"
                  label="Banner Home"
                  value={filters.home_featured}
                  onChange={(event) =>
                    setFilters({ ...filters, home_featured: event.target.value })
                  }
                >
                  <option value="">Tất cả</option>
                  <option value="true">Đã chọn banner</option>
                  <option value="false">Chưa chọn banner</option>
                </CFormSelect>
              </CCol>
              {Object.entries({
                search: 'Tên hoặc tổ chức',
                country: 'Quốc gia',
                deadline_from: 'Deadline từ',
                deadline_to: 'Deadline đến',
              }).map(([key, label]) => (
                <CCol md={key === 'search' ? 4 : 2} key={key}>
                  <CFormInput
                    id={`filter-${key}`}
                    label={label}
                    type={key.startsWith('deadline') ? 'date' : 'text'}
                    value={filters[key]}
                    onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
                  />
                </CCol>
              ))}
              <CCol md={3}>
                <CFormInput
                  id="filter-major"
                  label="Ngành học"
                  list="major-filter-options"
                  placeholder="Tất cả ngành"
                  value={filters.major}
                  onChange={(event) => setFilters({ ...filters, major: event.target.value })}
                />
                <datalist id="major-filter-options">
                  {majorOptions.map((option) => (
                    <option key={option.value} value={option.label} />
                  ))}
                </datalist>
              </CCol>
              {['type', 'program_type'].map((key) => (
                <CCol md={3} key={key}>
                  <CFormSelect
                    id={`filter-${key}`}
                    label={fields[key]}
                    value={filters[key]}
                    onChange={(event) => setFilters({ ...filters, [key]: event.target.value })}
                  >
                    <option value="">Tất cả</option>
                    {taxonomy[key].map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>
              ))}
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-status"
                  label="Trạng thái"
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="">Tất cả trạng thái</option>
                  {['pending', 'published', 'rejected', 'archived'].map((s) => (
                    <option key={s} value={s}>
                      {labels[s]}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-source"
                  label="Nguồn học bổng"
                  value={filters.source_name}
                  disabled={busy || sources.loading || !!sources.error}
                  onChange={(event) => setFilters({ ...filters, source_name: event.target.value })}
                >
                  <option value="">Tất cả nguồn</option>
                  {(sources.data?.data || []).map((source) => (
                    <option key={source.source_name} value={source.source_name}>
                      {source.source_name} ({source.count})
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-level"
                  label="Bậc học"
                  value={filters.study_level}
                  onChange={(e) => setFilters({ ...filters, study_level: e.target.value })}
                >
                  <option value="">Tất cả</option>
                  {Object.entries(levels).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-ai-filter"
                  label="Kiểm duyệt AI"
                  value={filters.ai_filter}
                  disabled={!aiConfig.data}
                  onChange={(e) => setFilters({ ...filters, ai_filter: e.target.value })}
                >
                  <option value="">Tất cả</option>
                  <option value="unprocessed">Chưa phân tích</option>
                  <option value="active">Đang chờ / đang phân tích</option>
                  <option value="needs_review">Có vấn đề cần kiểm tra</option>
                  <option value="ready">Có đề xuất, chưa ghi nhận vấn đề</option>
                  <option value="failed">Lỗi / cần phân tích lại</option>
                  <option value="applied">Đã áp dụng đề xuất</option>
                </CFormSelect>
              </CCol>
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-availability"
                  label="Hạn nộp"
                  value={filters.availability}
                  onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
                >
                  <option value="all">Tất cả hạn nộp</option>
                  <option value="active">Chưa hết hạn / chưa rõ hạn</option>
                  <option value="open">Còn hạn</option>
                  <option value="expired">Đã hết hạn</option>
                  <option value="unknown">Chưa công bố hạn</option>
                </CFormSelect>
              </CCol>
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-sort"
                  label="Sắp xếp"
                  value={filters.sort}
                  onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                >
                  <option value="newest">Mới nhất</option>
                  <option value="deadline_asc">Deadline gần nhất</option>
                  <option value="deadline_desc">Deadline xa nhất</option>
                </CFormSelect>
              </CCol>
              <CCol md={3}>
                <CFormSelect
                  id="scholarship-page-size"
                  label="Số bài mỗi trang"
                  value={pageSize}
                  disabled={busy}
                  onChange={(event) => {
                    setPage(1)
                    setPageSize(Number(event.target.value))
                  }}
                >
                  {[20, 50, 100].map((count) => (
                    <option key={count} value={count}>
                      {count} bài/trang
                    </option>
                  ))}
                </CFormSelect>
              </CCol>
              <CCol className="d-flex align-items-end">
                <CButton type="submit" color="primary" disabled={busy}>
                  Tìm kiếm / lọc
                </CButton>
              </CCol>
            </CRow>
          </CForm>
        </CCardBody>
      </CCard>
      {sources.error && (
        <CAlert color="warning">
          {sources.error}{' '}
          <CButton size="sm" color="warning" variant="outline" onClick={sources.reload}>
            Tải lại nguồn
          </CButton>
        </CAlert>
      )}
      <Feedback remote={remote} />
      {remote.data && (
        <CCard>
          <CCardBody>
            <CTable responsive hover>
              <CTableHead>
                <CTableRow>
                  {['Học bổng', 'Quốc gia / bậc học', 'Deadline', 'Trạng thái', 'Thao tác'].map(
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
                      <strong>{item.title}</strong>
                      {item.home_featured_order != null && (
                        <div className="small text-primary">Banner #{item.home_featured_order}</div>
                      )}
                      <div className="small text-body-secondary">{item.organization}</div>
                      <div className="small text-body-secondary">
                        Nguồn: {item.source_name || 'Chưa có nguồn'}
                      </div>
                      {item.rejection_reason && (
                        <div className="small text-danger">{item.rejection_reason}</div>
                      )}
                    </CTableDataCell>
                    <CTableDataCell>
                      {item.country || '—'}
                      <div className="small">
                        {item.study_levels?.map((v) => levels[v] || v).join(', ')}
                      </div>
                    </CTableDataCell>
                    <CTableDataCell>{item.deadline?.slice(0, 10) || '—'}</CTableDataCell>
                    <CTableDataCell>
                      <Status value={item.status} />
                      {!item.official_url?.trim() && (
                        <div className="small text-warning-emphasis">
                          Thiếu link chính thức · cần bổ sung
                        </div>
                      )}
                      <div className="small mt-1">
                        {{ expired: 'Đã hết hạn', open: 'Còn hạn', unknown: 'Chưa công bố hạn' }[
                          item.deadline_status
                        ] || ''}
                      </div>
                      {aiByScholarship.has(String(item.id)) && (
                        <div className="small mt-2">
                          {aiLabels[aiByScholarship.get(String(item.id)).status]}
                        </div>
                      )}
                    </CTableDataCell>
                    <CTableDataCell>
                      <div className="d-flex gap-2 flex-wrap">
                        <CButton
                          size="sm"
                          color="primary"
                          variant="outline"
                          disabled={busy}
                          onClick={() => openEditor(item.id)}
                        >
                          Xem / sửa
                        </CButton>
                        {Object.entries(actions)
                          .filter(([key]) =>
                            key === 'delete'
                              ? ['pending', 'rejected'].includes(item.status) && !item.published_at
                              : key === 'approve' || key === 'reject'
                                ? item.status === 'pending'
                                : item.status === 'published',
                          )
                          .map(([key, label]) => (
                            <CButton
                              key={key}
                              size="sm"
                              color={key === 'delete' || key === 'reject' ? 'danger' : 'secondary'}
                              variant="outline"
                              disabled={busy || (key === 'approve' && !item.official_url?.trim())}
                              title={
                                key === 'approve' && !item.official_url?.trim()
                                  ? 'Bổ sung link trang chính thức trong Xem / sửa trước khi duyệt'
                                  : undefined
                              }
                              onClick={() => {
                                setDialog({ item, action: key })
                                setReason('')
                                setError('')
                              }}
                            >
                              {label}
                            </CButton>
                          ))}
                      </div>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
            {!remote.data.data.length && (
              <p className="text-center py-4">Không có học bổng phù hợp.</p>
            )}
            <Pager
              page={page}
              total={remote.data.total}
              limit={pageSize}
              onChange={setPage}
              disabled={busy}
            />
          </CCardBody>
        </CCard>
      )}
      <CModal
        size="xl"
        visible={!!editor}
        onClose={closeEditor}
        backdrop="static"
        aria-labelledby="scholarship-editor-title"
      >
        <CModalHeader closeButton={!busy}>
          <CModalTitle id="scholarship-editor-title">
            {editor?.id ? 'Chi tiết / chỉnh sửa học bổng' : 'Thêm học bổng'}
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {editor && (
            <CForm id="scholarship-form" onSubmit={save}>
              {error && <CAlert color="danger">{error}</CAlert>}
              {editor.id && (
                <ScholarshipAiReview
                  key={editor.id}
                  scholarshipId={editor.id}
                  pending={editor.status === 'pending'}
                  hasUnsavedChanges={editorDirty}
                  busy={busy}
                  onBusyChange={setBusy}
                  onApplied={(item) => {
                    setEditor(toEditor(item))
                    setEditorDirty(false)
                    remote.reload()
                    aiReviews.reload()
                  }}
                />
              )}
              <ScholarshipDuplicateCheck
                key={JSON.stringify([editor.id, editor.official_url, editor.scholarship_cycle])}
                scholarshipId={editor.id}
                officialUrl={editor.official_url}
                cycle={editor.scholarship_cycle}
                disabled={busy}
              />
              <fieldset disabled={busy}>
                <CRow className="g-3">
                  {Object.entries(fields).map(([key, label]) => (
                    <CCol md={6} key={key}>
                      {taxonomy[key] ? (
                        <CFormSelect
                          id={`editor-${key}`}
                          label={label}
                          value={editor[key] || ''}
                          onChange={(event) => change(key, event.target.value)}
                        >
                          <option value="">Chưa xác định</option>
                          {editor[key] &&
                            !taxonomy[key].some((option) => option.value === editor[key]) && (
                              <option value={editor[key]}>{editor[key]} (giá trị hiện có)</option>
                            )}
                          {taxonomy[key].map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </CFormSelect>
                      ) : (
                        <CFormInput
                          id={`editor-${key}`}
                          label={label}
                          text={
                            key === 'official_url'
                              ? 'Trang thông tin học bổng của đơn vị cấp học bổng hoặc trường; không dùng link form đăng ký.'
                              : key === 'scholarship_cycle'
                                ? 'Đợt được xác nhận từ nguồn, ví dụ 2027, 2026-2027 hoặc 2027-dot-1. Không đoán theo hạn nộp.'
                                : undefined
                          }
                          required={
                            key === 'title' ||
                            (key === 'official_url' && editor.status === 'published')
                          }
                          maxLength={
                            key === 'title' || key === 'organization'
                              ? 255
                              : key === 'scholarship_cycle'
                                ? 80
                                : ['country', 'continent', 'type'].includes(key)
                                  ? 100
                                  : key === 'source_name'
                                    ? 150
                                    : undefined
                          }
                          type={
                            key === 'deadline'
                              ? 'date'
                              : ['official_url', 'image_url', 'source_url'].includes(key)
                                ? 'url'
                                : 'text'
                          }
                          value={editor[key] || ''}
                          onChange={(e) => change(key, e.target.value)}
                        />
                      )}
                    </CCol>
                  ))}
                  <CCol md={6}>
                    <CFormSelect
                      id="editor-home-featured-order"
                      label="Banner trên Home"
                      value={editor.home_featured_order}
                      text="Chọn một trong 5 vị trí cho bài đã duyệt, có hạn nộp và còn hạn. Bài hết hạn sẽ ngừng hiển thị. Lọc Banner Home để tìm và gỡ bài đang giữ vị trí trước khi thay bài khác."
                      onChange={(event) => change('home_featured_order', event.target.value)}
                    >
                      <option value="">Không chọn banner</option>
                      {[1, 2, 3, 4, 5].map((slot) => (
                        <option
                          key={slot}
                          value={String(slot)}
                          disabled={
                            editor.status !== 'published' ||
                            !editor.deadline ||
                            editor.deadline <
                              new Intl.DateTimeFormat('en-CA', {
                                timeZone: 'Asia/Ho_Chi_Minh',
                                year: 'numeric',
                                month: '2-digit',
                                day: '2-digit',
                              }).format(new Date())
                          }
                        >
                          Vị trí {slot}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>
                  <CCol xs={12}>
                    <fieldset>
                      <legend className="fs-6">Bậc học (chọn ít nhất một)</legend>
                      {Object.entries(levels).map(([key, label]) => (
                        <CFormCheck
                          inline
                          key={key}
                          id={`level-${key}`}
                          label={label}
                          checked={editor.study_levels.includes(key)}
                          onChange={(e) =>
                            change(
                              'study_levels',
                              e.target.checked
                                ? [...editor.study_levels, key]
                                : editor.study_levels.filter((v) => v !== key),
                            )
                          }
                        />
                      ))}
                    </fieldset>
                  </CCol>
                  <CCol xs={12}>
                    <CFormTextarea
                      id="scholarship-majors"
                      label="Ngành học (mỗi dòng một ngành hoặc phân cách bằng dấu phẩy)"
                      rows={3}
                      text="Nhập tên Anh hoặc Việt. Có thể nhập nhiều ngành; tên chưa nhận diện được giữ nguyên. Chỉ nhập Mọi ngành khi nguồn ghi rõ."
                      value={editor.majors}
                      onChange={(e) => change('majors', e.target.value)}
                    />
                  </CCol>
                  {Object.entries(textFields).map(([key, label]) => (
                    <CCol xs={12} key={key}>
                      <CFormTextarea
                        id={`editor-${key}`}
                        label={label}
                        rows={key === 'content_html' ? 6 : 4}
                        value={editor[key] || ''}
                        onChange={(e) => change(key, e.target.value)}
                      />
                    </CCol>
                  ))}
                  <CCol xs={12}>
                    <ScholarshipHtmlPreview html={editor.content_html || ''} />
                  </CCol>
                  {editor.original_content_html && (
                    <CCol xs={12}>
                      <CFormTextarea
                        id="scholarship-original-html"
                        label="HTML gốc từ nguồn (chỉ đọc)"
                        rows={4}
                        value={editor.original_content_html}
                        readOnly
                      />
                    </CCol>
                  )}
                </CRow>
              </fieldset>
            </CForm>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={busy} onClick={closeEditor}>
            Đóng
          </CButton>
          {editor?.id && (
            <CButton
              color="primary"
              variant="outline"
              disabled={busy}
              onClick={(event) => {
                const form = document.getElementById('scholarship-form')
                if (form?.reportValidity()) save(event, true)
              }}
            >
              Lưu rồi mở bài tiếp theo
            </CButton>
          )}
          <CButton color="primary" type="submit" form="scholarship-form" disabled={busy}>
            {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
          </CButton>
        </CModalFooter>
      </CModal>
      <CModal
        visible={!!dialog}
        onClose={() => !busy && setDialog(null)}
        backdrop="static"
        aria-labelledby="scholarship-action-title"
      >
        <CModalHeader closeButton={!busy}>
          <CModalTitle id="scholarship-action-title">{actions[dialog?.action]}</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {error && <CAlert color="danger">{error}</CAlert>}
          <p>{dialog?.item.title}</p>
          {dialog?.action === 'delete' && (
            <p>Học bổng sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.</p>
          )}
          {dialog?.action === 'reject' && (
            <CFormTextarea
              id="scholarship-reject-reason"
              label="Lý do từ chối"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={busy} onClick={() => setDialog(null)}>
            Hủy
          </CButton>
          <CButton
            color="danger"
            disabled={busy || (dialog?.action === 'reject' && !reason.trim())}
            onClick={act}
          >
            {busy ? 'Đang xử lý…' : 'Xác nhận'}
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}
