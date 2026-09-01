/** 前端備援：後端 columnLabels 未就緒時仍顯示常見英文欄位中文名 */
export const FALLBACK_COLUMN_LABELS = {
  symbol: '股票代號',
  code: '股票代號',
  date: '日期',
  period: '財報期間',
  name: '名稱',
  id: '序號',
  stock_no: '股票代號',
  stock_name: '股票名稱',
  market: '市場',
  industry: '產業',
  open_price: '開盤價',
  high_price: '最高價',
  low_price: '最低價',
  close_price: '收盤價',
  volume: '成交量',
  change: '漲跌',
  change_percent: '漲跌幅(%)',
  transaction_count: '成交筆數',
  daily_return: '日報酬率',
  weekly_return: '週報酬率',
  monthly_return: '月報酬率',
  quarterly_return: '季報酬率',
  yearly_return: '年報酬率',
  pe_ratio: '本益比',
  pb_ratio: '股價淨值比',
  dividend_yield: '殖利率',
  trade_date: '成交日期',
  revenue_month: '營收月份',
  month_revenue: '當月營收',
  margin_buy: '融資買進',
  margin_sell: '融資賣出',
  margin_balance: '融資今日餘額',
  short_balance: '融券今日餘額',
  foreign_net: '外資買賣超',
  investment_trust_net: '投信買賣超',
  dealer_net: '自營商買賣超',
  total_net: '三大法人合計',
  created_at: '建立時間',
  updated_at: '更新時間',
}

export function resolveColumnLabel(column, apiLabels = {}) {
  const key = String(column ?? '')
  if (!key) return ''
  return apiLabels[key] || FALLBACK_COLUMN_LABELS[key] || key
}

export function mergeColumnLabels(apiLabels = {}, columns = []) {
  const out = { ...apiLabels }
  for (const col of columns) {
    const key = String(col ?? '')
    if (!key) continue
    if (!out[key]) out[key] = resolveColumnLabel(key, apiLabels)
  }
  return out
}
