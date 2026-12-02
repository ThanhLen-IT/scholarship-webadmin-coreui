import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { CAlert, CButton } from '@coreui/react'
import { api } from '../../services/api'

export default function ScholarshipDuplicateCheck({ scholarshipId, officialUrl, cycle, disabled }) {
  const key = JSON.stringify([scholarshipId || null, officialUrl || '', cycle || ''])
  const [result, setResult] = useState(null)
  const matches = result?.key === key ? result.data : null
  const [failure, setFailure] = useState(null)
  const error = failure?.key === key ? failure.message : ''
  const [runningKey, setRunningKey] = useState(null)
  const running = runningKey === key
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])

  async function check() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setRunningKey(key)
    setFailure(null)
    try {
      const result = await api('/admin/scholarships/duplicates/check', {
        method: 'POST',
        signal: controller.signal,
        body: {
          official_url: officialUrl,
          scholarship_cycle: cycle || null,
          exclude_id: scholarshipId || null,
        },
      })
      if (!controller.signal.aborted) setResult({ key, data: result.data })
    } catch (err) {
      if (!controller.signal.aborted) setFailure({ key, message: err.message })
    } finally {
      if (!controller.signal.aborted) setRunningKey(null)
    }
  }

  return (
    <div className="my-3">
      {!officialUrl?.trim() && (
        <CAlert color="warning">
          Chưa có link trang thông báo chính thức. Có thể lưu bài chờ duyệt, nhưng chưa thể kiểm tra
          trùng hoặc công khai. Không dùng link form hay bài tổng hợp YBOX.
        </CAlert>
      )}
      <CButton
        type="button"
        color="secondary"
        variant="outline"
        disabled={disabled || running || !officialUrl?.trim()}
        onClick={check}
      >
        {running ? 'Đang kiểm tra…' : 'Kiểm tra trùng theo trang chính thức và đợt/năm'}
      </CButton>
      {error && (
        <CAlert color="danger" className="mt-2">
          {error}
        </CAlert>
      )}
      {matches && (
        <CAlert color={matches.length ? 'warning' : 'info'} className="mt-2">
          {matches.length ? (
            <>
              Có bài cần đối chiếu. Không tự gộp hoặc ghi đè:
              <ul className="mb-0">
                {matches.map((item) => (
                  <li key={item.id}>
                    #{item.id} — {item.title} — đợt {item.scholarship_cycle || 'chưa rõ'} (
                    {item.status}).{' '}
                    {item.duplicate_kind === 'duplicate'
                      ? 'Trùng URL và đợt.'
                      : 'Chưa rõ có cùng đợt; cần xác nhận trước khi công khai.'}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            'Chưa thấy bài trùng theo URL chính thức và đợt đã nhập. Kết quả này không xác minh các URL khác có cùng học bổng.'
          )}
        </CAlert>
      )}
    </div>
  )
}
ScholarshipDuplicateCheck.propTypes = {
  scholarshipId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  officialUrl: PropTypes.string,
  cycle: PropTypes.string,
  disabled: PropTypes.bool,
}
