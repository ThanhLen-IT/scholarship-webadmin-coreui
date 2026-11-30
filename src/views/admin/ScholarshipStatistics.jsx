import { CCard, CCardBody, CCol, CRow } from '@coreui/react'
import { CChartBar, CChartDoughnut } from '@coreui/react-chartjs'
import { labels, Feedback, useRemote } from './shared'
import { aiLabels } from './ScholarshipAiReview'
const levelLabels = {
  bachelor: 'Cử nhân',
  master: 'Thạc sĩ',
  doctoral: 'Tiến sĩ',
  other: 'Trao đổi / khác',
  all: 'Tất cả bậc',
  unknown: 'Chưa xác định',
}
const colors = ['#5856d6', '#3399ff', '#2eb85c', '#f9b115', '#e55353', '#6b7785']
const options = {
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
}
export default function ScholarshipStatistics() {
  const remote = useRemote('/admin/statistics', 30000),
    data = remote.data?.data
  const bar = (rows) => ({
    labels: rows.map((row) => row.label),
    datasets: [{ label: 'Số bài', data: rows.map((row) => row.count), backgroundColor: colors }],
  })
  return (
    <section className="mt-4">
      <h3 className="h4">Thống kê học bổng</h3>
      <Feedback remote={remote} />
      {data && (
        <CRow className="g-4">
          {[
            [
              'Theo trạng thái',
              data.statuses.map((row) => ({
                label: labels[row.status] || row.status,
                count: row.count,
              })),
            ],
            ['Theo nguồn', data.sources],
            [
              'Theo bậc học',
              data.study_levels.map((row) => ({
                ...row,
                label: levelLabels[row.label] || row.label,
              })),
            ],
          ].map(([title, rows]) => (
            <CCol lg={4} key={title}>
              <CCard className="h-100">
                <CCardBody>
                  <h4 className="h6">{title}</h4>
                  {rows.length ? (
                    <div style={{ height: 260 }}>
                      <CChartBar aria-label={title} data={bar(rows)} options={options} />
                    </div>
                  ) : (
                    <p>Chưa có dữ liệu.</p>
                  )}
                  {title === 'Theo bậc học' && (
                    <p className="small text-body-secondary mt-2">
                      Một bài nhiều bậc học được tính ở từng bậc.
                    </p>
                  )}
                </CCardBody>
              </CCard>
            </CCol>
          ))}
          <CCol lg={4}>
            <CCard className="h-100">
              <CCardBody>
                <h4 className="h6">Trạng thái AI mới nhất mỗi bài</h4>
                {data.ai.length ? (
                  <div style={{ height: 280 }}>
                    <CChartDoughnut
                      aria-label="Trạng thái kiểm duyệt AI"
                      data={{
                        labels: data.ai.map((row) => aiLabels[row.status] || row.status),
                        datasets: [
                          { data: data.ai.map((row) => row.count), backgroundColor: colors },
                        ],
                      }}
                      options={{ maintainAspectRatio: false }}
                    />
                  </div>
                ) : (
                  <p>Chưa có lượt phân tích AI.</p>
                )}
              </CCardBody>
            </CCard>
          </CCol>
          <CCol lg={8}>
            <CCard className="h-100">
              <CCardBody>
                <h4 className="h6">Kết quả crawler theo nguồn — 7 ngày gần nhất</h4>
                {data.crawls.length ? (
                  <div style={{ height: 280 }}>
                    <CChartBar
                      aria-label="Kết quả crawler theo nguồn"
                      data={{
                        labels: data.crawls.map((row) => row.source_name),
                        datasets: [
                          ['found', 'Tìm thấy', '#3399ff'],
                          ['saved', 'Lưu mới', '#2eb85c'],
                          ['skipped', 'Bỏ qua', '#f9b115'],
                          ['failed', 'Lỗi', '#e55353'],
                        ].map(([key, label, color]) => ({
                          label,
                          data: data.crawls.map((row) => row[key] || 0),
                          backgroundColor: color,
                        })),
                      }}
                      options={{
                        maintainAspectRatio: false,
                        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                      }}
                    />
                  </div>
                ) : (
                  <p>Chưa có lượt crawl trong 7 ngày.</p>
                )}
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      )}
    </section>
  )
}
