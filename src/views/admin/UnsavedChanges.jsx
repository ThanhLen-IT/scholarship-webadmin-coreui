import { useCallback } from 'react'
import PropTypes from 'prop-types'
import { useBeforeUnload, useBlocker } from 'react-router-dom'
import { CButton, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle } from '@coreui/react'

export function DiscardDialog({ visible, onKeep, onDiscard }) {
  return (
    <CModal visible={visible} backdrop="static" onClose={onKeep} aria-labelledby="discard-title">
      <CModalHeader>
        <CModalTitle id="discard-title">Thay đổi chưa được lưu</CModalTitle>
      </CModalHeader>
      <CModalBody>Bạn có thay đổi chưa lưu. Rời khỏi đây sẽ bỏ các thay đổi này.</CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={onKeep}>
          Tiếp tục chỉnh sửa
        </CButton>
        <CButton color="danger" onClick={onDiscard}>
          Bỏ thay đổi và rời đi
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
DiscardDialog.propTypes = {
  visible: PropTypes.bool,
  onKeep: PropTypes.func.isRequired,
  onDiscard: PropTypes.func.isRequired,
}
export default function UnsavedChanges({ dirty }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      currentLocation.pathname + currentLocation.search !==
        nextLocation.pathname + nextLocation.search,
  )
  useBeforeUnload(
    useCallback(
      (event) => {
        if (dirty) {
          event.preventDefault()
          event.returnValue = ''
        }
      },
      [dirty],
    ),
  )
  return (
    <DiscardDialog
      visible={blocker.state === 'blocked'}
      onKeep={() => blocker.reset?.()}
      onDiscard={() => blocker.proceed?.()}
    />
  )
}
UnsavedChanges.propTypes = { dirty: PropTypes.bool }
