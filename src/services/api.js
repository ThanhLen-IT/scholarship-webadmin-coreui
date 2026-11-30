const KEY = 'scholarship_admin_token'
export const tokenStorage = {
  get: () => sessionStorage.getItem(KEY),
  set: (token) => sessionStorage.setItem(KEY, token),
  clear: () => sessionStorage.removeItem(KEY),
}
export async function api(
  path,
  { body, binary = false, timeoutMs = 30000, signal, ...options } = {},
) {
  const headers = new Headers(options.headers)
  const token = tokenStorage.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !multipart) headers.set('Content-Type', 'application/json')
  const controller = new AbortController()
  let timedOut = false
  const abort = () => controller.abort(signal?.reason)
  if (signal?.aborted) abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  try {
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || '/api'}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
    })
    if (response.ok && binary) return await response.blob()
    const result = await response.json().catch((error) => {
      if (controller.signal.aborted) throw error
      return null
    })
    if (!response.ok || result?.success === false) {
      if (token && (response.status === 401 || result?.code === 'ACCOUNT_INACTIVE')) {
        window.dispatchEvent(new CustomEvent('admin-session-invalid', { detail: result?.message }))
      }
      throw new Error(result?.message || `Yêu cầu thất bại (${response.status})`)
    }
    if (!result) throw new Error('Backend trả về dữ liệu không hợp lệ.')
    return result
  } catch (error) {
    if (timedOut)
      throw new Error(
        'Yêu cầu quá thời gian chờ. Với thao tác ghi, hãy tải lại dữ liệu để kiểm tra kết quả trước khi thử lại.',
      )
    if (signal?.aborted || error.name === 'AbortError') throw error
    if (error instanceof TypeError)
      throw new Error('Không kết nối được backend. Kiểm tra máy chủ và cấu hình proxy.')
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
export function query(values) {
  return new URLSearchParams(
    Object.entries(values).filter(([, v]) => v !== '' && v != null),
  ).toString()
}
