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
  let delayed = false,
    resolveCheck
  async function api(url, options = {}) {
    calls.push({ url, ...options })
    if (url === '/admin/scholarships/duplicates/check') {
      if (delayed)
        return new Promise((resolve) => {
          resolveCheck = resolve
        })
      return { success: true, data: [] }
    }
    if (url.startsWith('/admin/scholarships?'))
      return {
        success: true,
        total: 3,
        totalPages: 1,
        data: [
          {
            id: 1,
            title: 'Missing official URL',
            status: 'pending',
            official_url: null,
            study_levels: ['master'],
          },
          {
            id: 2,
            title: 'Ready for review',
            status: 'pending',
            official_url: 'https://school.test/program',
            study_levels: ['master'],
          },
          {
            id: 3,
            title: 'Published program',
            status: 'published',
            published_at: '2026-01-01',
            official_url: 'https://school.test/program-2',
            study_levels: ['master'],
          },
        ],
      }
    if (url === '/admin/scholarships/3')
      return {
        success: true,
        data: {
          id: 3,
          title: 'Published program',
          status: 'published',
          deadline: '2099-12-31',
          official_url: 'https://school.test/program-2',
          study_levels: ['master'],
          home_featured_order: 2,
        },
      }
    if (url === '/admin/scholarships/2')
      return {
        success: true,
        data: {
          id: 2,
          title: 'Ready for review',
          status: 'pending',
          official_url: 'https://school.test/program',
          study_levels: ['master'],
          majors: ['information_technology', 'computer_science', 'BFA programs'],
        },
      }
    if (url.startsWith('/admin/scholarships/ai/status'))
      return { success: true, data: { configured: false, enabled: false, counts: {} } }
    return { success: true, data: [] }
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
  const shared = await compile('src/views/admin/shared.jsx', { '../../services/api': { api } })
  const Duplicate = await compile('src/views/admin/ScholarshipDuplicateCheck.jsx', {
    '../../services/api': { api },
  })
  const root = createRoot(document.getElementById('root'))
  async function act(fn) {
    await React.act(async () => {
      await fn()
      await new Promise((r) => setTimeout(r, 30))
    })
  }
  const checkButton = () =>
    [...document.querySelectorAll('button')].find((b) =>
      b.textContent.includes('Kiểm tra trùng theo'),
    )
  try {
    await act(() =>
      root.render(
        React.createElement(Duplicate, { scholarshipId: 1, officialUrl: '', cycle: '2027' }),
      ),
    )
    assert.match(document.body.textContent, /Chưa có link/)
    assert.equal(checkButton().disabled, true)
    await act(() =>
      root.render(
        React.createElement(Duplicate, {
          scholarshipId: 1,
          officialUrl: 'https://school.test/a',
          cycle: '2027',
        }),
      ),
    )
    await act(() => checkButton().click())
    assert.match(document.body.textContent, /Chưa thấy bài trùng/)
    await act(() =>
      root.render(
        React.createElement(Duplicate, {
          scholarshipId: 1,
          officialUrl: 'https://school.test/a',
          cycle: '2028',
        }),
      ),
    )
    assert.ok(!document.body.textContent.includes('Chưa thấy bài trùng'))
    delayed = true
    await act(() => checkButton().click())
    await act(() =>
      root.render(
        React.createElement(Duplicate, {
          scholarshipId: 1,
          officialUrl: 'https://school.test/b',
          cycle: '2028',
        }),
      ),
    )
    await act(() =>
      resolveCheck({
        success: true,
        data: [{ id: 10, title: 'Outdated match', duplicate_kind: 'duplicate' }],
      }),
    )
    assert.ok(!document.body.textContent.includes('Outdated match'))
    delayed = false
    const Null = () => null
    const Ai = Object.assign(() => null, { aiLabels: {} })
    const Unsaved = Object.assign(() => null, { DiscardDialog: Null })
    const majorHelpers = await compile('src/utils/scholarshipMajors.js', {
      '../data/scholarshipMajors.json': require('../src/data/scholarshipMajors.json'),
    })
    assert.equal(majorHelpers.majorLabel('IT'), 'Công nghệ thông tin')
    assert.equal(majorHelpers.majorLabel('BFA programs'), 'BFA programs')
    assert.equal(
      JSON.stringify(majorHelpers.parseMajors('IT, CNTT; Computer Science\nComputer')),
      JSON.stringify(['information_technology', 'computer_science', 'Computer']),
    )
    const Main = await compile('src/views/admin/Scholarships.jsx', {
      '../../utils/scholarshipMajors': majorHelpers,
      '../../data/scholarshipTaxonomy.json': require('../src/data/scholarshipTaxonomy.json'),
      '../../services/api': {
        api,
        query: (values) =>
          new URLSearchParams(
            Object.entries(values).filter(([, v]) => v !== '' && v != null),
          ).toString(),
      },
      'react-router-dom': { useSearchParams: () => [new URLSearchParams()] },
      './shared': shared,
      './ScholarshipAiReview': Ai,
      './UnsavedChanges': Unsaved,
      './ScholarshipHtmlPreview': Null,
      './AiBatchProgress': Null,
      './ScholarshipDuplicateCheck': Duplicate,
      './ScholarshipCleanup': Null,
    })
    await act(() => root.render(React.createElement(Main)))
    const major = document.getElementById('filter-major')
    assert.ok(major instanceof dom.window.HTMLInputElement)
    assert.ok(document.querySelector('#major-filter-options option[value=\"Công nghệ thông tin\"]'))
    await act(() => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(
        major,
        'Khoa học máy tính',
      )
      major.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    })
    const bannerFilter = document.getElementById('filter-home-featured')
    assert.ok(bannerFilter)
    await act(() => {
      bannerFilter.value = 'true'
      bannerFilter.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
    const funding = document.getElementById('filter-type')
    const program = document.getElementById('filter-program_type')
    assert.ok(funding instanceof dom.window.HTMLSelectElement)
    assert.ok(program instanceof dom.window.HTMLSelectElement)
    assert.ok(
      [...funding.options].some(
        (option) => option.value === 'full' && option.textContent === 'Toàn phần',
      ),
    )
    assert.ok(
      [...program.options].some(
        (option) => option.value === 'exchange' && option.textContent === 'Trao đổi ngắn hạn',
      ),
    )
    await act(() => {
      funding.value = 'full'
      funding.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
    await act(() => {
      program.value = 'exchange'
      program.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
    })
    await act(() =>
      program
        .closest('form')
        .dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })),
    )
    assert.ok(
      calls.some(
        (call) =>
          call.url.startsWith('/admin/scholarships?') &&
          new URL('http://test' + call.url).searchParams.get('home_featured') === 'true' &&
          new URL('http://test' + call.url).searchParams.get('type') === 'full' &&
          new URL('http://test' + call.url).searchParams.get('program_type') === 'exchange' &&
          new URL('http://test' + call.url).searchParams.get('major') === 'Khoa học máy tính',
      ),
    )
    const rows = [...document.querySelectorAll('tbody tr')]
    const missing = rows.find((r) => r.textContent.includes('Missing official URL'))
    const ready = rows.find((r) => r.textContent.includes('Ready for review'))
    const published = rows.find((r) => r.textContent.includes('Published program'))
    assert.ok(missing)
    assert.ok(ready)
    assert.ok(published)
    const approve = (row) =>
      [...row.querySelectorAll('button')].find((b) => b.textContent === 'Duyệt và công khai')
    assert.equal(approve(missing).disabled, true)
    assert.match(missing.textContent, /Thiếu link chính thức/)
    assert.equal(approve(ready).disabled, false)
    assert.equal(approve(published), undefined)
    assert.ok(!published.textContent.includes('Xóa vĩnh viễn'))
    await act(() =>
      [...ready.querySelectorAll('button')]
        .find((button) => button.textContent === 'Xem / sửa')
        .click(),
    )
    const pendingBanner = document.getElementById('editor-home-featured-order')
    assert.ok([...pendingBanner.options].filter((o) => o.value).every((o) => o.disabled))
    assert.equal(pendingBanner.options[0].disabled, false)
    const majors = document.getElementById('scholarship-majors')
    assert.ok(majors)
    assert.equal(majors.value, 'Công nghệ thông tin\nKhoa học máy tính\nBFA programs')
    await act(() => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, 'value').set.call(
        majors,
        'IT; CNTT\nComputer Science\nBFA programs',
      )
      majors.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    })
    await act(() =>
      document
        .getElementById('scholarship-form')
        .dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })),
    )
    const saved = calls.find(
      (call) => call.url === '/admin/scholarships/2' && call.method === 'PUT',
    )
    assert.ok(saved)
    assert.equal(
      JSON.stringify(saved.body.majors),
      JSON.stringify(['information_technology', 'computer_science', 'BFA programs']),
    )
    assert.equal(saved.body.home_featured_order, null)
    async function editPublished() {
      const row = [...document.querySelectorAll('tbody tr')].find((r) =>
        r.textContent.includes('Published program'),
      )
      await act(() =>
        [...row.querySelectorAll('button')].find((b) => b.textContent === 'Xem / sửa').click(),
      )
    }
    async function saveBanner(value) {
      const select = document.getElementById('editor-home-featured-order')
      assert.equal(select.value, '2')
      assert.ok([...select.options].every((o) => !o.disabled))
      await act(() => {
        select.value = value
        select.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
      })
      await act(() =>
        document
          .getElementById('scholarship-form')
          .dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })),
      )
      return calls.filter((c) => c.url === '/admin/scholarships/3' && c.method === 'PUT').at(-1)
    }
    await editPublished()
    assert.equal((await saveBanner('5')).body.home_featured_order, 5)
    await editPublished()
    assert.equal((await saveBanner('')).body.home_featured_order, null)
    console.log(
      'Passed: missing-link guidance, approval guard, URL/cycle changes and stale duplicate responses.',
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
