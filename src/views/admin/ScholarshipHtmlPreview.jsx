import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { CButton } from '@coreui/react'

export function previewDocument(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html')
  doc
    .querySelectorAll(
      'script,iframe,object,embed,form,input,button,base,meta,link,style,svg,math,map,area',
    )
    .forEach((node) => node.remove())
  doc.querySelectorAll('*').forEach((node) => {
    for (const attr of [...node.attributes]) {
      if (/^on/i.test(attr.name) || ['srcdoc', 'formaction', 'srcset'].includes(attr.name))
        node.removeAttribute(attr.name)
    }
    if (node.tagName === 'A') {
      node.setAttribute('title', node.getAttribute('href') || '')
      node.removeAttribute('href')
      node.removeAttribute('target')
    }
    if (node.tagName === 'IMG' && !/^https?:\/\//i.test(node.getAttribute('src') || ''))
      node.removeAttribute('src')
  })
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>body{font:16px/1.65 system-ui,sans-serif;padding:16px;overflow-wrap:anywhere;color:#222;background:white}img,table{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px}a{color:#2861b8;text-decoration:underline}pre{white-space:pre-wrap}</style></head><body>${doc.body.innerHTML}</body></html>`
}
export default function ScholarshipHtmlPreview({ html }) {
  const [mobile, setMobile] = useState(false)
  const content = useMemo(() => previewDocument(html), [html])
  return (
    <section className="mt-3 border rounded p-3">
      <div className="d-flex justify-content-between gap-2 align-items-center mb-2">
        <h4 className="h6 mb-0">Xem trước nội dung HTML</h4>
        <CButton size="sm" color="secondary" onClick={() => setMobile(!mobile)}>
          {mobile ? 'Xem rộng' : 'Khung điện thoại'}
        </CButton>
      </div>
      <p className="small text-body-secondary">
        Nội dung đang chỉnh sửa; bố cục ứng dụng Android có thể khác. Liên kết trong bản xem trước
        không mở trang ngoài.
      </p>
      <iframe
        title="Xem trước nội dung học bổng"
        sandbox=""
        referrerPolicy="no-referrer"
        srcDoc={content}
        style={{
          width: mobile ? 360 : '100%',
          maxWidth: '100%',
          height: 420,
          border: '1px solid #ddd',
          background: '#fff',
        }}
      />
    </section>
  )
}
ScholarshipHtmlPreview.propTypes = { html: PropTypes.string }
