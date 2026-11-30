import { CAlert, CCard, CCardBody, CProgress, CProgressBar } from '@coreui/react'
import { date, Feedback, useRemote } from './shared'
export default function AiBatchProgress() {
  const remote = useRemote('/admin/scholarships/ai/batches', 5000)
  return (
    <CCard className="mb-4">
      <CCardBody>
        <h3 className="h5">Tiến độ các lô AI của bạn</h3>
        <Feedback remote={remote} />
        {remote.data && !remote.data.data.length && (
          <p className="mb-0 text-body-secondary">Chưa có lượt phân tích theo lô.</p>
        )}
        {(remote.data?.data || []).slice(0, 5).map((batch) => (
          <div className="border-top pt-3 mt-3" key={batch.id}>
            <p className="mb-1">
              {date(batch.created_at)} · {batch.filters.source_name || 'Các nguồn đã chọn'} · Khớp{' '}
              {batch.matched} bài
            </p>
            <p className="small mb-2">
              Tiếp nhận {batch.total} · Đang chờ {batch.queued} · Đang phân tích {batch.running} ·
              Hoàn thành {batch.completed} · Lỗi / cần làm lại {batch.failed} · Bỏ qua{' '}
              {batch.skipped_count}
            </p>
            <CProgress>
              <CProgressBar value={batch.progress} color={batch.failed ? 'warning' : 'success'}>
                {batch.progress}% đã xử lý
              </CProgressBar>
            </CProgress>
            {batch.skipped_count > 0 && (
              <details className="mt-2 small">
                <summary>Lý do bỏ qua</summary>
                <ul>
                  {batch.skipped.map((row) => (
                    <li key={row.scholarship_id}>
                      #{row.scholarship_id}: {row.reason}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {batch.failed > 0 && (
              <CAlert color="warning" className="mt-2 mb-0">
                Dùng bộ lọc AI “Lỗi / cần phân tích lại” để kiểm tra và chọn lượt thử lại.
              </CAlert>
            )}
          </div>
        ))}
      </CCardBody>
    </CCard>
  )
}
