import catalog from '../data/scholarshipMajors.json'

const fold = (value) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
const aliases = new Map()
const labels = new Map()
for (const [code, label, names] of catalog) {
  labels.set(code, label)
  for (const name of [code, label, ...names]) aliases.set(fold(name), code)
}
export const majorOptions = catalog.map(([value, label]) => ({ value, label }))
export const majorCode = (value) => aliases.get(fold(value)) || value.trim()
export const majorLabel = (value) =>
  typeof value === 'string' ? labels.get(majorCode(value)) || value : ''
export const parseMajors = (text) => {
  const values = text
    .split(/[,;\n]/)
    .map((value) => value.trim())
    .filter(Boolean)
    .map(majorCode)
  return [...new Map(values.map((value) => [fold(value), value])).values()]
}
