function cellValue(value) {
  if (value == null || value === '') return ''
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'boolean') return value
  return String(value)
}

function safeSheetName(label) {
  const raw = String(label || '資料').replace(/[\\/?*[\]:]/g, ' ').trim() || '資料'
  return raw.slice(0, 31)
}

export function fileStamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
}

export async function downloadWorkbook({ sheetName, columns, rows, filename }) {
  const XLSX = await import('xlsx')
  const header = columns.map((c) => String(c))
  const aoa = [
    header,
    ...rows.map((row) => header.map((col) => cellValue(row?.[col]))),
  ]
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName(sheetName))
  XLSX.writeFile(wb, filename)
}
