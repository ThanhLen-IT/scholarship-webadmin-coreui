const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const vm = require('node:vm')

async function main() {
  const { JSDOM } = require('jsdom')
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' })
  for (const key of [
    'window',
    'document',
    'HTMLElement',
    'Element',
    'Node',
    'Event',
    'MouseEvent',
    'MutationObserver',
    'getComputedStyle',
  ])
    global[key] =
      key === 'getComputedStyle' ? dom.window.getComputedStyle.bind(dom.window) : dom.window[key]
  const revoked = []
  dom.window.URL.createObjectURL = () => 'blob:moderation-photo-fixture'
  dom.window.URL.revokeObjectURL = (url) => revoked.push(url)
  global.IS_REACT_ACT_ENVIRONMENT = true
  const React = require('react')
  const { createRoot } = require('react-dom/client')
  const { transformWithOxc } = await import('vite')

  const calls = []
  let fail = false,
    resolveWrite
  const users = [
    {
      id: 11,
      full_name: 'User Fixture',
      username: 'len123',
      email: 'user@test.invalid',
      role: 'user',
      is_active: true,
      closed_at: null,
    },
    {
      id: 12,
      full_name: 'Protected Admin',
      email: 'admin@test.invalid',
      role: 'admin',
      is_active: true,
      closed_at: null,
    },
  ]
  const posts = [
    {
      id: 21,
      title: 'Pending fixture',
      image_url: '/api/posts/images/11111111-1111-4111-8111-111111111111.webp',
      content: 'Text <script>never execute</script>',
      author_name: 'Author',
      author_username: 'author123',
      author_active: true,
      moderation_status: 'pending',
    },
  ]
  async function api(url, options = {}) {
    calls.push({ url, ...options })
    if (url.startsWith('/posts/images/')) return { type: 'image/webp' }
    if (options.method === 'PATCH') {
      if (fail) throw new Error('Tài khoản vừa thay đổi. Hãy tải lại.')
      return new Promise((r) => {
        resolveWrite = r
      })
    }
    if (url.startsWith('/admin/moderation/audit'))
      return {
        success: true,
        total: 1,
        data: [
          {
            id: 1,
            admin_id: 1,
            before_status: 'active',
            after_status: 'suspended',
            reason: 'Audit fixture',
          },
        ],
      }
    return { success: true, total: 41, data: url.startsWith('/admin/users') ? users : posts }
  }
  async function compile(relative, dependencies) {
    const source = await fs.readFile(path.join(__dirname, '..', relative), 'utf8')
    const transformed = await transformWithOxc(source, relative, { jsx: { runtime: 'automatic' } })
    const names = []
    let defaultName
    const combined = transformed.code.replace(
      /import\s+(\w+)\s*,\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/g,
      (_, name, list, module) =>
        `const ${name} = require(${JSON.stringify(module)}); const {${list.replace(/\bas\b/g, ':')}} = require(${JSON.stringify(module)});`,
    )
    let code = combined.replace(
      /import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/g,
      (_, list, module) =>
        `const {${list.replace(/\bas\b/g, ':')}} = require(${JSON.stringify(module)});`,
    )
    code = code
      .replace(
        /import\s+(\w+)\s+from\s*['"]([^'"]+)['"];?/g,
        (_, name, module) => `const ${name} = require(${JSON.stringify(module)});`,
      )
      .replace(/export default function (\w+)/g, (_, name) => {
        defaultName = name
        return 'function ' + name
      })
      .replace(/export (function|const) (\w+)/g, (_, kind, name) => {
        names.push(name)
        return `${kind} ${name}`
      })
    if (names.length) code += '\nObject.assign(module.exports, {' + names.join(',') + '});'
    if (defaultName) code += '\nmodule.exports = ' + defaultName + ';'
    const mod = { exports: {} }
    vm.runInNewContext(
      code,
      {
        module: mod,
        exports: mod.exports,
        require: (name) => (name in dependencies ? dependencies[name] : require(name)),
        window: dom.window,
        document: dom.window.document,
        AbortController,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        URL: dom.window.URL,
        console,
        Headers,
      },
      { filename: relative },
    )
    return mod.exports
  }

  const query = (values) =>
    new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v != null)).toString()
  const shared = await compile('src/views/admin/shared.jsx', { '../../services/api': { api } })
  const Moderation = await compile('src/views/admin/Moderation.jsx', {
    '../../services/api': { api, query },
    './shared': shared,
  })
  const root = createRoot(document.getElementById('root'))
  async function act(fn) {
    await React.act(async () => {
      await fn()
      await new Promise((r) => setTimeout(r, 40))
    })
  }
  const button = (text) =>
    [...document.querySelectorAll('button')].find((x) => x.textContent === text)
  async function value(selector, text) {
    await act(() => {
      const el = document.querySelector(selector)
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, text)
      el.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
  }
  try {
    await act(() => root.render(React.createElement(Moderation, { key: 'users', kind: 'users' })))
    assert.match(document.body.textContent, /User Fixture/)
    await act(() => button('Sau').click())
    assert.ok(calls.some((c) => c.url.startsWith('/admin/users?') && c.url.includes('page=2')))
    await act(() => button('Xem / xử lý').click())
    assert.match(document.body.textContent, /Audit fixture/)
    assert.equal(button('Xác nhận khóa tài khoản').disabled, true)
    await value('#moderation-reason', 'Account reviewed')
    fail = true
    await act(() => button('Xác nhận khóa tài khoản').click())
    assert.match(document.body.textContent, /Tài khoản vừa thay đổi/)
    fail = false
    await act(() => button('Xác nhận khóa tài khoản').click())
    const write = calls.filter((c) => c.method === 'PATCH').at(-1)
    assert.deepEqual(JSON.parse(JSON.stringify(write.body)), {
      is_active: false,
      expected_active: true,
      reason: 'Account reviewed',
    })
    assert.equal(button('Đang lưu…').disabled, true)
    await act(() => resolveWrite({ success: true }))
    assert.match(document.body.textContent, /Đã lưu thao tác/)
    await act(() =>
      [...document.querySelectorAll('button')]
        .filter((x) => x.textContent === 'Xem / xử lý')[1]
        .click(),
    )
    assert.match(document.body.textContent, /Tài khoản quản trị được bảo vệ/)
    assert.equal(button('Xác nhận khóa tài khoản'), undefined)
    await act(() => button('Đóng').click())
    await act(() => root.render(React.createElement(Moderation, { key: 'posts', kind: 'posts' })))
    assert.ok(
      calls.some((c) => c.url.startsWith('/admin/posts?') && c.url.includes('status=pending')),
    )
    await act(() => button('Xem / xử lý').click())
    assert.match(document.body.textContent, /<script>never execute<\/script>/)
    assert.equal(document.querySelector('script'), null)
    assert.equal(
      document.querySelector('img[alt="Ảnh đính kèm bài viết"]').getAttribute('src'),
      'blob:moderation-photo-fixture',
    )
    assert.ok(calls.some((c) => c.url.startsWith('/posts/images/') && c.binary === true))
    await value('#moderation-reason', 'Content reviewed')
    await act(() => button('Duyệt và công khai bài').click())
    const approve = calls.filter((c) => c.method === 'PATCH').at(-1)
    assert.equal(approve.url, '/admin/posts/21/moderation')
    assert.equal(approve.body.expected_status, 'pending')
    assert.equal(approve.body.status, 'published')
    await act(() => resolveWrite({ success: true }))
    assert.ok(revoked.includes('blob:moderation-photo-fixture'))
    console.log(
      'Passed: users/posts pagination, protected admin, reasons, stale-state errors, audit, safe text and approval payload.',
    )
  } finally {
    await act(() => root.unmount())
    dom.window.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
