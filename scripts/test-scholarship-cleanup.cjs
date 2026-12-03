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
  let conflict = true,
    eligible = 25
  async function api(url, options = {}) {
    calls.push({ url, ...options })
    if (url === '/admin/crawler/sources')
      return {
        success: true,
        data: [{ sourceName: 'YBOX' }, { sourceName: 'YBOX' }, { sourceName: 'UIT Forum' }],
      }
    if (url.endsWith('/preview'))
      return {
        success: true,
        data: {
          preview_id: 'fixture-preview',
          source_name: options.body.source_name,
          eligible_count: eligible,
          related_count: 1,
          active_ai_count: 2,
          legacy_pending_count: 3,
        },
      }
    if (url.endsWith('/execute')) {
      if (conflict) throw new Error('Bản xem trước đã hết hạn')
      return { success: true, data: { deleted_count: 24, skipped_count: 1 } }
    }
    throw new Error('Unexpected API ' + url)
  }
  async function compile(relative, dependencies) {
    const source = await fs.readFile(path.join(__dirname, '..', relative), 'utf8')
    const transformed = await transformWithOxc(source, relative, { jsx: { runtime: 'automatic' } })
    const names = []
    let defaultName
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
  const shared = await compile('src/views/admin/shared.jsx', { '../../services/api': { api } })
  const Component = await compile('src/views/admin/ScholarshipCleanup.jsx', {
    '../../services/api': { api },
    './shared': shared,
  })
  const root = createRoot(document.getElementById('root'))
  let reloads = 0
  async function act(fn) {
    await React.act(async () => {
      await fn()
      await new Promise((r) => setTimeout(r, 30))
    })
  }
  const button = (text) =>
    [...document.querySelectorAll('button')].find((b) => b.textContent === text)
  async function click(text) {
    assert.ok(button(text), text)
    await act(() => button(text).click())
  }
  try {
    await act(() => root.render(React.createElement(Component, { onDeleted: () => reloads++ })))
    const select = document.getElementById('cleanup-source')
    assert.equal(select.options.length, 3)
    await act(() => {
      select.value = 'YBOX'
      select.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
    await click('Xóa bài crawl chưa duyệt')
    assert.equal(calls.find((c) => c.url.endsWith('/preview')).body.source_name, 'YBOX')
    assert.match(document.body.textContent, /25 bài/)
    assert.match(document.body.textContent, /mọi trang/)
    assert.match(document.body.textContent, /3 bài cũ/)
    await click('Xóa 25 bài chưa duyệt')
    assert.match(document.body.textContent, /Bản xem trước đã hết hạn/)
    assert.equal(reloads, 0)
    conflict = false
    await click('Xóa 25 bài chưa duyệt')
    const action = calls.filter((c) => c.url.endsWith('/execute')).at(-1)
    assert.deepEqual(JSON.parse(JSON.stringify(action.body)), {
      preview_id: 'fixture-preview',
      confirm_count: 25,
    })
    assert.equal(reloads, 1)
    assert.match(document.body.textContent, /Đã xóa 24 bài/)
    eligible = 0
    await click('Xóa bài crawl chưa duyệt')
    assert.equal(button('Xóa 0 bài chưa duyệt').disabled, true)
    console.log(
      'Passed: cleanup scope, all-page count, legacy protection, confirmation, retry, refresh, empty state.',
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
