import { useState } from 'react'
import {
  CAlert,
  CBadge,
  CFormSelect,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CRow,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { CChartLine } from '@coreui/react-chartjs'
import PropTypes from 'prop-types'
import { date, Feedback, useRemote } from './shared'

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
const hour = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})
const chartOptions = {
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  scales: { y: { beginAtZero: true } },
}

export default function Monitoring() {
  const [hours, setHours] = useState(24)
  const remote = useRemote(`/admin/monitoring?hours=${hours}`, 30000)
  const monitoring = remote.data?.data

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h2 className="mb-0">Giám sát hệ thống</h2>
        <CFormSelect
          style={{ maxWidth: 220 }}
          aria-label="Khoảng giám sát"
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
        >
          <option value={24}>24 giờ gần nhất</option>
          <option value={72}>3 ngày gần nhất</option>
          <option value={168}>7 ngày gần nhất</option>
        </CFormSelect>
        <CButton color="secondary" variant="outline" onClick={remote.reload}>
          Làm mới
        </CButton>
      </div>
      <Feedback remote={remote} />
      {monitoring && <Metrics data={monitoring} />}
    </>
  )
}

function Metrics({
  data: {
    services,
    summary,
    series,
    recentErrors,
    startedAt,
    collectedAt,
    host,
    hostSeries = [],
    alerts = [],
    externalAlertsConfigured,
    externalAlertDelivery,
    hours = 24,
  },
}) {
  const errorRate = summary.requests
    ? number.format((100 * summary.serverErrors) / summary.requests) + '%'
    : '—'
  const labels = series.map((point) => hour.format(new Date(point.from)))
  const cards = [
    ['Yêu cầu API', number.format(summary.requests)],
    ['Phản hồi 4xx', number.format(summary.clientErrors)],
    ['Phản hồi 5xx', `${number.format(summary.serverErrors)} · ${errorRate}`],
    ['Độ trễ p95 ước tính', summary.p95Ms == null ? '—' : `${number.format(summary.p95Ms)} ms`],
  ]

  return (
    <>
      <div className="d-flex flex-wrap gap-3 mb-2">
        <span>
          Backend{' '}
          <CBadge color={services.backend === 'up' ? 'success' : 'danger'}>
            {services.backend === 'up' ? 'Đang chạy' : 'Không khả dụng'}
          </CBadge>
        </span>
        <span>
          PostgreSQL{' '}
          <CBadge color={services.database === 'ready' ? 'success' : 'danger'}>
            {services.database === 'ready' ? 'Sẵn sàng' : 'Mất kết nối'}
          </CBadge>
        </span>
      </div>
      <p className="small text-body-secondary">
        Lịch sử {hours} giờ được lưu trong database (giữ tối đa 7 ngày). Tiến trình hiện tại khởi
        động {date(startedAt)} · Cập nhật {date(collectedAt)}. Mẫu giám sát được ghi mỗi phút; lần
        khởi động mới có thể thiếu tối đa một phút chưa ghi.
      </p>
      {alerts.map((alert) => (
        <CAlert key={alert.key} color={alert.level}>
          {alert.message}
        </CAlert>
      ))}
      <p className="small text-body-secondary">
        Cảnh báo trên giao diện: CPU/RAM/ổ đĩa từ 90%, lỗi 5xx từ 5% khi có ít nhất 20 request/giờ.
        Gửi cảnh báo ra ngoài:{' '}
        {externalAlertsConfigured ? 'đã cấu hình webhook' : 'chưa cấu hình webhook'}.
      </p>
      {externalAlertDelivery?.state === 'failed' && (
        <CAlert color="warning">
          Lần gửi cảnh báo ra ngoài gần nhất thất bại ({date(externalAlertDelivery.at)}). Kiểm tra
          webhook; hệ thống thử lại khi còn cảnh báo.
        </CAlert>
      )}
      {host && (
        <CRow className="g-3 mb-4">
          {[
            [
              'CPU',
              host.cpuPercent == null ? 'Chờ mẫu tiếp theo' : number.format(host.cpuPercent) + '%',
            ],
            ['RAM máy chủ', number.format(host.memory.usedPercent) + '%'],
            ['Ổ đĩa', host.disk ? number.format(host.disk.usedPercent) + '%' : 'Chưa đọc được'],
            ['RAM tiến trình Node', number.format(host.process.rss / 1024 / 1024) + ' MB'],
          ].map(([label, value]) => (
            <CCol sm={6} xl={3} key={label}>
              <CCard>
                <CCardBody>
                  <h3 className="h6">{label}</h3>
                  <p className="fs-4 mb-0">{value}</p>
                </CCardBody>
              </CCard>
            </CCol>
          ))}
        </CRow>
      )}
      {hostSeries.length > 0 && (
        <CCard className="mb-4">
          <CCardBody>
            <h3 className="h6">Tài nguyên máy chủ — trung bình mỗi giờ</h3>
            <div style={{ height: 260 }}>
              <CChartLine
                aria-label="CPU RAM ổ đĩa máy chủ theo giờ"
                data={{
                  labels: hostSeries.map((point) => hour.format(new Date(point.from))),
                  datasets: [
                    ['cpu', 'CPU', '#3399ff'],
                    ['memory', 'RAM', '#5856d6'],
                    ['disk', 'Ổ đĩa', '#f9b115'],
                  ].map(([key, label, color]) => ({
                    label,
                    borderColor: color,
                    data: hostSeries.map((point) => point[key]),
                  })),
                }}
                options={{ ...chartOptions, scales: { y: { beginAtZero: true, max: 100 } } }}
              />
            </div>
          </CCardBody>
        </CCard>
      )}
      <CRow className="g-3 mb-4">
        {cards.map(([label, value]) => (
          <CCol sm={6} xl={3} key={label}>
            <CCard className="h-100">
              <CCardBody>
                <h3 className="h6">{label}</h3>
                <p className="fs-4 fw-semibold mb-0">{value}</p>
              </CCardBody>
            </CCard>
          </CCol>
        ))}
      </CRow>
      {summary.requests ? (
        <CRow className="g-3 mb-4">
          <CCol lg={6}>
            <CCard className="h-100">
              <CCardBody>
                <h3 className="h6">Lưu lượng và mã lỗi theo giờ</h3>
                <div style={{ height: 260 }}>
                  <CChartLine
                    aria-label="Lưu lượng API, phản hồi 4xx và 5xx theo giờ"
                    data={{
                      labels,
                      datasets: [
                        {
                          label: 'Yêu cầu',
                          borderColor: '#1685c7',
                          data: series.map((p) => p.requests),
                        },
                        {
                          label: '4xx',
                          borderColor: '#c38116',
                          data: series.map((p) => p.clientErrors),
                        },
                        {
                          label: '5xx',
                          borderColor: '#d6404e',
                          data: series.map((p) => p.serverErrors),
                        },
                      ],
                    }}
                    options={chartOptions}
                  />
                </div>
              </CCardBody>
            </CCard>
          </CCol>
          <CCol lg={6}>
            <CCard className="h-100">
              <CCardBody>
                <h3 className="h6">Độ trễ p95 theo giờ</h3>
                <div style={{ height: 260 }}>
                  <CChartLine
                    aria-label="Độ trễ p95 ước tính theo giờ, đơn vị mili giây"
                    data={{
                      labels,
                      datasets: [
                        {
                          label: 'p95 (ms)',
                          borderColor: '#744bd1',
                          data: series.map((p) => p.p95Ms),
                        },
                      ],
                    }}
                    options={chartOptions}
                  />
                </div>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      ) : (
        <p>Chưa ghi nhận yêu cầu API trong khoảng theo dõi.</p>
      )}
      <CCard>
        <CCardBody>
          <h3 className="h6">Lỗi máy chủ gần đây</h3>
          {recentErrors.length ? (
            <CTable responsive className="mb-0">
              <CTableHead>
                <CTableRow>
                  {['Thời gian', 'Endpoint', 'HTTP', 'Độ trễ', 'Mã yêu cầu'].map((label) => (
                    <CTableHeaderCell key={label} scope="col">
                      {label}
                    </CTableHeaderCell>
                  ))}
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {recentErrors.map((error) => (
                  <CTableRow key={error.request_id}>
                    <CTableDataCell>{date(error.timestamp)}</CTableDataCell>
                    <CTableDataCell>
                      {error.method} {error.route}
                    </CTableDataCell>
                    <CTableDataCell>{error.status}</CTableDataCell>
                    <CTableDataCell>{number.format(error.duration_ms)} ms</CTableDataCell>
                    <CTableDataCell>
                      <code>{error.request_id}</code>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          ) : (
            <p className="mb-0">Chưa ghi nhận lỗi 5xx.</p>
          )}
        </CCardBody>
      </CCard>
    </>
  )
}

Metrics.propTypes = { data: PropTypes.object.isRequired }
