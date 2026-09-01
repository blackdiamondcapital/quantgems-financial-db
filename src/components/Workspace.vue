<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { fetchCatalog, fetchTableExport, fetchTableRows } from '../api.js'
import { downloadWorkbook, fileStamp } from '../lib/exportExcel.js'
import { mergeColumnLabels, resolveColumnLabel } from '../lib/columnLabels.js'

const props = defineProps({
  allowed: { type: Boolean, default: false },
})

const catalog = ref([])
const groups = ref([])
const activeId = ref('tw_stock_symbols')
const loading = ref(false)
const error = ref('')
const rows = ref([])
const columns = ref([])
const columnLabels = ref({})
const total = ref(0)
const offset = ref(0)
const limit = 40
const symbol = ref('2330')
const dateFrom = ref('')
const dateTo = ref('')
const period = ref('202602')
const q = ref('')
const exporting = ref(false)
const exportNote = ref('')

const EXPORT_MAX = 5000

const active = computed(() => catalog.value.find((t) => t.id === activeId.value) || catalog.value[0] || null)

function currentFilters() {
  return {
    symbol: symbol.value,
    date_from: dateFrom.value,
    date_to: dateTo.value,
    period: period.value,
    q: q.value,
  }
}

function labelFor(column) {
  return resolveColumnLabel(column, columnLabels.value)
}

function applyColumnLabels(apiLabels, cols) {
  columnLabels.value = mergeColumnLabels(apiLabels, cols)
}

function formatCell(col, value) {
  if (value == null || value === '') return '—'
  if (typeof value === 'number') {
    const abs = Math.abs(value)
    if (abs >= 1e8) return `${(value / 1e8).toLocaleString('zh-TW', { maximumFractionDigits: 2 })}億`
    if (Number.isInteger(value) || abs >= 100) return value.toLocaleString('zh-TW')
    return value.toLocaleString('zh-TW', { maximumFractionDigits: 4 })
  }
  return String(value)
}

function cellClass(col, value) {
  if (typeof value !== 'number') return ''
  const key = String(col || '').toLowerCase()
  if (!/(change|return|漲跌)/.test(key)) return 'num'
  if (value > 0) return 'num up'
  if (value < 0) return 'num down'
  return 'num'
}

async function loadCatalog() {
  const json = await fetchCatalog()
  catalog.value = json?.data?.tables || []
  groups.value = json?.data?.groups || []
  if (!catalog.value.some((t) => t.id === activeId.value) && catalog.value[0]) {
    activeId.value = catalog.value[0].id
  }
}

async function loadRows() {
  if (!props.allowed || !activeId.value) return
  loading.value = true
  error.value = ''
  try {
    const json = await fetchTableRows(activeId.value, {
      ...currentFilters(),
      limit,
      offset: offset.value,
    })
    const data = json?.data || {}
    rows.value = data.rows || []
    columns.value = (data.columns || []).filter((c) => !/^raw_/i.test(String(c))).slice(0, 48)
    applyColumnLabels(data.columnLabels, data.columns)
    total.value = Number(data.total || 0)
  } catch (e) {
    rows.value = []
    columns.value = e?.body?.data?.columns || []
    applyColumnLabels(e?.body?.data?.columnLabels, columns.value)
    total.value = 0
    error.value = e?.message || '查詢失敗'
  } finally {
    loading.value = false
  }
}

function selectTable(id) {
  activeId.value = id
  offset.value = 0
}

function groupedTables(group) {
  return catalog.value.filter((t) => t.group === group)
}

async function collectRowsByPaging() {
  const pageSize = 100
  const all = []
  let cols = []
  let totalCount = 0
  for (let off = 0; off < EXPORT_MAX; off += pageSize) {
    const json = await fetchTableRows(activeId.value, {
      ...currentFilters(),
      limit: pageSize,
      offset: off,
    })
    const data = json?.data || {}
    cols = data.columns || cols
    if (data.columnLabels || data.columns) applyColumnLabels(data.columnLabels, data.columns || cols)
    totalCount = Number(data.total || 0)
    const batch = data.rows || []
    all.push(...batch)
    if (!batch.length || all.length >= totalCount || all.length >= EXPORT_MAX) break
  }
  return { columns: cols, rows: all.slice(0, EXPORT_MAX), total: totalCount }
}

async function exportExcel() {
  if (!props.allowed || exporting.value || !activeId.value) return
  exporting.value = true
  error.value = ''
  exportNote.value = ''
  try {
    let columnsOut = []
    let rowsOut = []
    let totalCount = 0
    let truncated = false
    try {
      const json = await fetchTableExport(activeId.value, currentFilters())
      const data = json?.data || {}
      columnsOut = data.columns || []
      applyColumnLabels(data.columnLabels, columnsOut)
      rowsOut = data.rows || []
      totalCount = Number(data.total || 0)
      truncated = Boolean(data.truncated)
    } catch (e) {
      if (e?.status !== 404) throw e
      const paged = await collectRowsByPaging()
      columnsOut = paged.columns
      rowsOut = paged.rows
      totalCount = paged.total
      truncated = totalCount > rowsOut.length
    }
    if (!columnsOut.length || !rowsOut.length) {
      error.value = '沒有可匯出的列。請先查詢並確認篩選條件。'
      return
    }
    const label = active.value?.label || activeId.value
    const tag = String(symbol.value || period.value || q.value || '篩選').replace(/[\\/:*?"<>|]/g, '_')
    await downloadWorkbook({
      sheetName: label,
      columns: columnsOut,
      rows: rowsOut,
      columnLabels: columnLabels.value,
      filename: `QuantGems_${activeId.value}_${tag}_${fileStamp()}.xlsx`,
    })
    exportNote.value = truncated
      ? `已匯出前 ${rowsOut.length.toLocaleString('zh-TW')} 列（符合條件共 ${totalCount.toLocaleString('zh-TW')} 列，上限 ${EXPORT_MAX.toLocaleString('zh-TW')}）。`
      : `已匯出 ${rowsOut.length.toLocaleString('zh-TW')} 列。`
  } catch (e) {
    error.value = e?.message || '匯出 Excel 失敗'
  } finally {
    exporting.value = false
  }
}

function estLabel(n) {
  const v = Number(n)
  if (!Number.isFinite(v) || v <= 0) return ''
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M 列`
  if (v >= 1000) return `${Math.round(v / 1000)}K 列`
  return `${v} 列`
}

onMounted(async () => {
  try {
    await loadCatalog()
    await loadRows()
  } catch (e) {
    error.value = e?.message || '無法載入目錄'
  }
})

watch(() => props.allowed, (ok) => { if (ok) loadRows() })
watch(activeId, () => { offset.value = 0; exportNote.value = ''; columnLabels.value = {}; loadRows() })
</script>

<template>
  <div class="workspace">
    <select class="mobile-select" :value="activeId" @change="selectTable($event.target.value)">
      <option v-for="t in catalog" :key="t.id" :value="t.id">{{ t.group }}／{{ t.label }}</option>
    </select>

    <nav class="table-nav desktop-nav" aria-label="資料表">
      <h2>NEON 資料表</h2>
      <div v-for="group in groups" :key="group">
        <div class="group-label">{{ group }}</div>
        <button
          v-for="t in groupedTables(group)"
          :key="t.id"
          type="button"
          class="table-btn"
          :class="{ active: t.id === activeId }"
          @click="selectTable(t.id)"
        >
          {{ t.label }}
          <small>{{ t.summary }}{{ estLabel(t.estRows) ? ` · ${estLabel(t.estRows)}` : '' }}</small>
        </button>
      </div>
    </nav>

    <section>
      <p v-if="active" class="meta-row">
        <strong>{{ active.label }}</strong>
        <span>{{ active.id }}</span>
        <span v-if="active.requireFilter">需代號或日期</span>
      </p>

      <form class="filters" @submit.prevent="offset = 0; loadRows()">
        <label>代號
          <input v-model.trim="symbol" placeholder="2330 或權證代碼" autocomplete="off" />
        </label>
        <label>日期起
          <input v-model="dateFrom" type="date" />
        </label>
        <label>日期迄
          <input v-model="dateTo" type="date" />
        </label>
        <label>財報期
          <input v-model.trim="period" placeholder="202602" />
        </label>
        <label>關鍵字
          <input v-model.trim="q" placeholder="名稱／產業" />
        </label>
        <button class="query-btn" type="submit">查詢</button>
        <button
          class="export-btn"
          type="button"
          :disabled="exporting || loading || !allowed"
          @click="exportExcel"
        >{{ exporting ? '匯出中…' : '匯出 Excel' }}</button>
      </form>

      <p v-if="error" class="error">{{ error }}</p>
      <p class="meta-row">
        {{ loading ? '載入中…' : `共 ${total.toLocaleString('zh-TW')} 列` }}
        <span v-if="exportNote">{{ exportNote }}</span>
      </p>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th v-for="col in columns" :key="col">{{ labelFor(col) }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows" :key="i">
              <td v-for="col in columns" :key="col" :class="cellClass(col, row[col])">
                {{ formatCell(col, row[col]) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button class="page-btn" type="button" :disabled="offset <= 0 || loading" @click="offset = Math.max(0, offset - limit); loadRows()">上一頁</button>
        <button class="page-btn" type="button" :disabled="offset + limit >= total || loading" @click="offset += limit; loadRows()">下一頁</button>
      </div>
    </section>
  </div>
</template>
