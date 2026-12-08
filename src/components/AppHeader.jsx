import { useDispatch, useSelector } from 'react-redux'
import { CButton, CContainer, CHeader, CHeaderToggler, useColorModes } from '@coreui/react'
import { Link, useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import { cilMenu } from '@coreui/icons'
import { useAuth } from '../auth/AuthContext'
export default function AppHeader() {
  const dispatch = useDispatch()
  const visible = useSelector((state) => state.sidebarShow)
  const { user } = useAuth()
  const navigate = useNavigate()
  const { colorMode, setColorMode } = useColorModes('coreui-free-react-admin-template-theme')
  return (
    <CHeader position="sticky" className="mb-4">
      <CContainer fluid className="px-4 gap-2">
        <CHeaderToggler
          aria-label="Ẩn hoặc hiện menu"
          onClick={() => dispatch({ type: 'set', sidebarShow: !visible })}
        >
          <CIcon icon={cilMenu} />
        </CHeaderToggler>
        <Link className="ms-auto d-flex align-items-center gap-2" to="/account">
          {user.avatar_url && (
            <img src={user.avatar_url} alt="" width={32} height={32} className="rounded-circle" />
          )}
          {user.full_name} {user.username ? `(@${user.username})` : ''} · Tài khoản
        </Link>
        <CButton
          size="sm"
          color="secondary"
          variant="outline"
          onClick={() => setColorMode(colorMode === 'dark' ? 'light' : 'dark')}
        >
          Sáng / tối
        </CButton>
        <CButton
          size="sm"
          color="danger"
          variant="outline"
          onClick={() => navigate('/authentication/logout')}
        >
          Đăng xuất
        </CButton>
      </CContainer>
    </CHeader>
  )
}
