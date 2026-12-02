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
  global.IS_REACT_ACT_ENVIRONMENT = true
  const React = require('react')
  const { createRoot } = require('react-dom/client')
  const { transformWithOxc } = await import('vite')
  const calls = []
  let pending = true,
    conflict = false
  const item = {
    id: 21,
    application_id: 11,
    outcome: 'awarded',
    status: 'pending',
    mentee_name: 'Lên',
    mentor_name: 'Mentor',
    scholarship_title: 'UIT',
    note: '<script>fixture</script>',
  }
  async function api(url, options = {}) {
    calls.push({ url, ...options })
    if (options.binary) return new dom.window.Blob(['%PDF-fixture'])
    if (options.method === 'PATCH') {
      if (conflict) throw new Error('Minh chứng đã được xử lý')
      pending = false
      return { success: true, message: 'Đã xác nhận kết quả học bổng.' }
    }
    return { success: true, total: pending ? 1 : 0, data: pending ? [item] : [] }
  }
  async function compile(relative, dependencies) {
    const source = await fs.readFile(path.join(__dirname, '..', relative), 'utf8')
    const transformed = await transformWithOxc(source, relative, { jsx: { runtime: 'automatic' } })
    const names = []
    let code = transformed.code.replace(
      /import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/g,
      (_, list, module) =>
        `const {${list.replace(/\bas\b/g, ':')}} = require(${JSON.stringify(module)});`,
    )
    code = code
      .replace(
        /import\s+(\w+)\s+from\s*['"]([^'"]+)['"];?/g,
        (_, name, module) => `const ${name} = require(${JSON.stringify(module)});`,
      )
      .replace(/export default function /g, 'module.exports = function ')
      .replace(/export (function|const) (\w+)/g, (_, kind, name) => {
        names.push(name)
        return `${kind} ${name}`
      })
    if (names.length) code += '\nObject.assign(module.exports, {' + names.join(',') + '});'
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
  const shared = await compile('src/views/admin/shared.jsx', { '../../services/api': { api } })
  const Component = await compile('src/views/admin/MentoringOutcomes.jsx', {
    '../../services/api': { api },
    './shared': shared,
  })
  const root = createRoot(document.getElementById('root'))
  async function act(fn) {
    await React.act(async () => {
      await fn()
      await new Promise((r) => setTimeout(r, 30))
    })
  }
  const button = (text) =>
    [...document.querySelectorAll('button')].find((b) => b.textContent === text)
  const click = async (text) => {
    const b = button(text)
    assert.ok(b, `Missing button: ${text}`)
    await act(() => b.click())
  }
  try {
    await act(() => root.render(React.createElement(Component)))
    assert.match(document.body.textContent, /Đạt học bổng/)
    assert.equal(document.querySelector('script'), null)
    await click('Từ chối minh chứng')
    await click('Xác nhận')
    assert.match(document.body.textContent, /Vui lòng ghi lý do/)
    assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0)
    await click('Hủy')
    await click('Duyệt kết quả')
    conflict = true
    await click('Xác nhận')
    assert.match(document.body.textContent, /Minh chứng đã được xử lý/)
    assert.ok(button('Xác nhận'))
    conflict = false
    await click('Xác nhận')
    assert.equal(calls.filter((c) => c.method === 'PATCH').at(-1).body.decision, 'approved')
    assert.match(document.body.textContent, /Không có minh chứng phù hợp/)
    assert.ok(
      calls.filter((c) => c.url.startsWith('/admin/mentoring/outcome-submissions?')).length >= 2,
    )
    await act(() => {
      const s = document.getElementById('outcome-status')
      s.value = 'rejected'
      s.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
    assert.ok(calls.at(-1).url.includes('status=rejected&page=1'))
    console.log(
      'Passed: outcome rendering, required rejection reason, conflict retry, approval, refresh and status filter.',
    )
  } finally {
    await act(() => root.unmount())
    dom.window.close()
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
