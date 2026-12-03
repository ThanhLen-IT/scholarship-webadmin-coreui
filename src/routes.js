import { lazy } from 'react'
export const routes = [
  {
    path: '/users',
    name: 'Quản lý người dùng',
    element: lazy(() => import('./views/admin/Users')),
  },
  {
    path: '/community',
    name: 'Kiểm duyệt cộng đồng',
    element: lazy(() => import('./views/admin/Community')),
  },
  {
    path: '/mentoring-outcomes',
    name: 'Kết quả học bổng',
    element: lazy(() => import('./views/admin/MentoringOutcomes')),
  },
  {
    path: '/account',
    name: 'Tài khoản của tôi',
    element: lazy(() => import('./views/admin/Account')),
  },
  { path: '/dashboard', name: 'Tổng quan', element: lazy(() => import('./views/admin/Overview')) },
  {
    path: '/monitoring',
    name: 'Giám sát hệ thống',
    element: lazy(() => import('./views/admin/Monitoring')),
  },
  {
    path: '/scholarships',
    name: 'Quản lý học bổng',
    element: lazy(() => import('./views/admin/Scholarships')),
  },
  { path: '/crawler', name: 'Crawler', element: lazy(() => import('./views/admin/Crawler')) },
  {
    path: '/mentor-verifications',
    name: 'Xác minh mentor',
    element: lazy(() => import('./views/admin/Mentors')),
  },
  {
    path: '/review-audit',
    name: 'Nhật ký xét duyệt',
    element: lazy(() => import('./views/admin/ReviewAudit')),
  },
  {
    path: '/support',
    name: 'Hộp thư hỗ trợ',
    element: lazy(() => import('./views/admin/Support')),
  },
]
