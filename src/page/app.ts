// The reference page. Every number is made and checked by the library (../index); this file only
// reads the form, calls the library and shows the result.
import {
  brregState,
  BrregLookup,
  checkAccountNumberOrIban,
  formatAccountNumber,
  formatIban,
  generateAccountNumber,
  generateAccountNumberForBank,
  generateFreeOrgnr,
  generateSyntheticOrgnr,
  isSyntheticOrgnr,
  generateKid,
  generateClassicFnr,
  generateSyntheticFnr,
  Gender,
  getBanks,
  lookupOrgnr,
  lookupPostalCode,
  Modulo,
  parseFnr,
  ClassicFnr,
  FnrKind,
  toIban,
  validateKid,
  validateOrgnr,
} from '../index'
import { Lang, TEXTS, TextKey } from './texts'

// ── Texts (Norwegian / English) ────────────────────────────────────────────────

const LANG_KEY = 'tv-lang'
let lang: Lang = 'no'
try {
  const saved = localStorage.getItem(LANG_KEY)
  lang =
    saved === 'no' || saved === 'en'
      ? saved
      : /^(nb|nn|no)\b/i.test(navigator.language || '')
        ? 'no'
        : 'en'
} catch {
  // storage blocked: follow the browser language for this visit
}

function t(key: TextKey, vars: Record<string, string | number> = {}): string {
  let s: string = TEXTS[lang][key] ?? TEXTS.no[key] ?? key
  for (const [k, v] of Object.entries(vars))
    s = s.split(`{${k}}`).join(String(v))
  return s
}

function applyLang() {
  document.documentElement.lang = lang
  document.title = lang === 'no' ? 'Testverdier' : 'Norwegian test values'
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => {
    const text = t(el.dataset.t as TextKey)
    // The footer holds a link written in texts.ts; everything else is plain text.
    if (el.dataset.t === 'foot') el.innerHTML = text
    else el.textContent = text
  })
  document
    .querySelectorAll<HTMLInputElement>('[data-t-placeholder]')
    .forEach((el) => {
      el.placeholder = t(el.dataset.tPlaceholder as TextKey)
    })
  $('tv-lang').textContent = t('langBtn')
  // Results were written in the old language.
  document.querySelectorAll('.tv-out').forEach((el) => (el.innerHTML = ''))
  $('tv-post-out').textContent = ''
}

// ── Small helpers ──────────────────────────────────────────────────────────────

const $ = (id: string) => document.getElementById(id) as HTMLElement
const input = (id: string) => $(id) as HTMLInputElement
const select = (id: string) => $(id) as HTMLSelectElement

function esc(s: unknown): string {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ] as string
  )
}

function msg(id: string, cls: string, text: string) {
  $(id).innerHTML = `<span class="${cls}">${esc(text)}</span>`
}

const count = () => parseInt(select('tv-count').value, 10) || 1

function copyBtn(value: string, key: TextKey = 'copy'): string {
  return `<button class="btn tv-mini" type="button" data-copy="${esc(value)}" data-label="${key}">${esc(t(key))}</button>`
}

async function copy(btn: HTMLButtonElement) {
  try {
    await navigator.clipboard.writeText(btn.dataset.copy ?? '')
    btn.textContent = t('copied')
    setTimeout(() => (btn.textContent = t(btn.dataset.label as TextKey)), 1200)
  } catch {
    // no clipboard access
  }
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}.${m}.${y}`
}

type Row = Record<string, string>

/**
 * One value: big, with a copy button and optional lines (HTML) under it.
 * Several: a list with "copy all" and a CSV download of every column.
 */
function show(
  id: string,
  name: string,
  rows: Row[],
  cols: string[],
  sub?: (r: Row) => string[]
) {
  const el = $(id)
  if (rows.length === 1) {
    const r = rows[0]
    el.innerHTML =
      `<div><span class="tv-val">${esc(r[cols[0]])}</span>${copyBtn(r[cols[0]])}</div>` +
      (sub
        ? sub(r)
            .map((s) => `<div class="tv-sub">${s}</div>`)
            .join('')
        : '')
    return
  }
  const list = rows.map((r) => r[cols[0]]).join('\n')
  el.innerHTML =
    `<textarea class="tv-list" name="values" aria-label="values" rows="${Math.min(rows.length, 8)}" readonly>${esc(list)}</textarea>` +
    `<div class="tv-row">${copyBtn(list, 'copyAll').replace('btn tv-mini', 'btn')}<button class="btn" type="button" data-k="csv">${esc(t('csv'))}</button></div>`
  ;(el.querySelector('[data-k="csv"]') as HTMLButtonElement).onclick = () =>
    downloadCsv(name, rows, cols)
}

function downloadCsv(name: string, rows: Row[], cols: string[]) {
  const q = (v: string | undefined) => {
    const s = v ?? ''
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const text = [
    cols.join(';'),
    ...rows.map((r) => cols.map((c) => q(r[c])).join(';')),
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })
  )
  a.download = `testverdier-${name}-${rows.length}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// ── Postcode ───────────────────────────────────────────────────────────────────

let postRequest = 0
async function postal() {
  const code = input('tv-post').value
  const el = $('tv-post-out')
  if (!/^\d{4}$/.test(code)) {
    el.textContent = ''
    return
  }
  const mine = ++postRequest
  el.className = 'tv-post-out'
  el.textContent = '…'
  try {
    const r = await lookupPostalCode(code)
    if (mine !== postRequest) return // a newer lookup has started
    el.className = `tv-post-out ${r.valid ? 'tv-ok' : 'tv-bad'}`
    el.textContent = r.valid ? `→ ${r.place}` : t('postUnknown')
  } catch {
    if (mine !== postRequest) return
    el.className = 'tv-post-out tv-bad'
    el.textContent = t('postFail')
  }
}

// ── Organisation number + Brønnøysund ───────────────────────────────────────────

const stateText = {
  active: 'stActive',
  bankrupt: 'stBankrupt',
  'winding-up': 'stWinding',
  'forced-winding-up': 'stForced',
} as const

/** [HTML, class] for what Brønnøysund said. */
function brregText(b: BrregLookup): [string, string] {
  const e = b.entity
  const deleted = (d?: string) =>
    t('brregGone', { date: d ? ' ' + esc(fmtDate(d)) : '' })
  if (b.status === 'free') return [esc(t('brregNone')), 'tv-sub']
  if (b.status === 'deleted') return [deleted(e.slettedato), 'tv-warn']
  const state = brregState(e)
  const st =
    state === 'deleted' ? deleted(e.slettedato) : esc(t(stateText[state]))
  const name = esc(e.navn ?? '')
  return [
    (b.status === 'sub'
      ? t('brregSub', { name })
      : t('brregMain', {
          name,
          form: esc(e.organisasjonsform?.beskrivelse ?? ''),
        })) + ` — ${st}`,
    'tv-warn',
  ]
}

async function orgValidate() {
  const n = input('tv-org-in').value.replace(/\s/g, '')
  if (!/^\d{9}$/.test(n)) return msg('tv-org-v', 'tv-bad', t('orgNeed9'))
  if (!validateOrgnr(n)) return msg('tv-org-v', 'tv-bad', t('orgBad', { n }))
  const el = $('tv-org-v')
  const ok = `<div class="tv-ok">${esc(t('orgOk', { n }))}</div>`
  // The synthetic ranges are never in the register, so there is nothing to look up.
  if (isSyntheticOrgnr(n))
    return void (el.innerHTML =
      ok + `<div class="tv-sub">${esc(t('orgSynthetic'))}</div>`)
  el.innerHTML = ok + `<div class="tv-sub">${esc(t('brregLooking'))}</div>`
  try {
    const [text, cls] = brregText(await lookupOrgnr(n))
    el.innerHTML = ok + `<div class="${cls} tv-detail">${text}</div>`
  } catch {
    el.innerHTML = ok + `<div class="tv-sub">${esc(t('brregFail'))}</div>`
  }
}

const orgReal = () => select('tv-org-sys').value === 'real'

function orgSystemChanged() {
  const note = $('tv-org-note')
  note.dataset.t = orgReal() ? 'orgGenNote' : 'orgSynNote'
  note.textContent = t(note.dataset.t as TextKey)
}

async function orgGenerate() {
  const total = count()
  if (!orgReal()) {
    const rows: Row[] = Array.from({ length: total }, () => ({
      orgnr: generateSyntheticOrgnr(),
      checked: 'synthetic',
    }))
    return show('tv-org-g', 'org', rows, ['orgnr', 'checked'], () => [
      esc(t('orgSynthetic')),
    ])
  }
  const out: Row[] = []
  const el = $('tv-org-g')
  let next = 0
  el.innerHTML = `<span class="tv-sub">${esc(t('brregChecking', { i: 0, n: total }))}</span>`
  // Up to six lookups at a time, so a list of 100 does not flood Brønnøysund.
  const worker = async () => {
    while (next < total) {
      next++
      const r = await generateFreeOrgnr()
      out.push({ orgnr: r.orgnr, checked: r.checked ? 'yes' : 'no' })
      if (total > 1)
        el.innerHTML = `<span class="tv-sub">${esc(t('brregChecking', { i: out.length, n: total }))}</span>`
    }
  }
  await Promise.all(Array.from({ length: Math.min(total, 6) }, worker))
  show('tv-org-g', 'org', out, ['orgnr', 'checked'], (r) => [
    r.checked === 'yes'
      ? esc(t('brregFree'))
      : `<span class="tv-warn">${esc(t('brregUnchecked'))}</span>`,
  ])
}

// ── National identity number ───────────────────────────────────────────────────

function fnrValidate() {
  const info = parseFnr(input('tv-fnr-in').value)
  const id = 'tv-fnr-v'
  if (!info.valid) {
    if (info.reason === 'length')
      return msg(id, 'tv-bad', t('fnrNeed11', { n: info.number.length }))
    if (info.reason === 'individual-number')
      return msg(id, 'tv-bad', t('fnrBadInd'))
    if (info.reason === 'control-digits')
      return msg(
        id,
        'tv-bad',
        t('fnrBadCtrl', {
          e: info.expectedControlDigits ?? '',
          g: info.number.slice(9),
        })
      )
    return msg(id, 'tv-bad', t('fnrBadDate'))
  }
  if (info.kind === 'fhnr') return msg(id, 'tv-ok', t('fnrFh'))
  const kindKey =
    info.kind === 'dnr' ? 'kDnr' : info.kind === 'hnr' ? 'kHnr' : 'kFnr'
  const kind = t(kindKey) + (info.synthetic ? ' — ' + t('synthetic') : '')
  $(id).innerHTML =
    `<div class="tv-ok">${esc(t('fnrOk', { kind }))}</div>` +
    `<div class="tv-sub">${esc(t('born', { d: fmtDate(info.birthDate ?? '') }))} · ${esc(t(info.gender === Gender.male ? 'male' : 'female'))}</div>`
}

const fnrClassic = () => select('tv-fnr-sys').value === 'classic'

/** H- and FH-numbers exist only in the real format; an FH-number has no date of birth or gender. */
function fnrSystemChanged() {
  const classic = fnrClassic()
  const type = select('tv-fnr-type')
  type
    .querySelectorAll<HTMLOptionElement>('option[data-classic]')
    .forEach((o) => {
      o.hidden = !classic
      o.disabled = !classic
    })
  if (type.selectedOptions[0]?.disabled) type.value = 'fnr'
  const fh = type.value === 'fhnr'
  select('tv-fnr-sex').disabled = fh
  input('tv-fnr-date').disabled = fh
  const note = $('tv-fnr-note')
  note.dataset.t = classic ? 'classicNote' : 'synNote'
  note.textContent = t(note.dataset.t as TextKey)
  note.classList.toggle('tv-warn', classic)
}

function fnrGenerate() {
  const birthDate = input('tv-fnr-date').value || undefined
  const type = select('tv-fnr-type').value as FnrKind
  const sex = select('tv-fnr-sex').value
  const gender =
    sex === 'male' ? Gender.male : sex === 'female' ? Gender.female : undefined
  const rows: Row[] = []
  try {
    for (let i = 0; i < count(); i++) {
      const s: ClassicFnr = fnrClassic()
        ? generateClassicFnr({ type, gender, birthDate })
        : generateSyntheticFnr({
            type: type === 'dnr' ? 'dnr' : 'fnr',
            gender,
            birthDate,
          })
      rows.push({
        number: s.number,
        born: s.birthDate ? fmtDate(s.birthDate) : '',
        gender:
          s.gender === undefined
            ? ''
            : t(s.gender === Gender.male ? 'male' : 'female'),
      })
    }
  } catch (e) {
    return msg(
      'tv-fnr-g',
      'tv-bad',
      e instanceof RangeError ? t('birthRange') : t('fnrBadDate')
    )
  }
  show('tv-fnr-g', 'fnr', rows, ['number', 'born', 'gender'], (r) => [
    r.born
      ? `${esc(t('born', { d: r.born }))} · ${esc(r.gender)}`
      : esc(t('fhNoBirth')),
  ])
}

// ── KID ────────────────────────────────────────────────────────────────────────

function kidValidate() {
  const n = input('tv-kid-in').value.replace(/\s/g, '')
  const modulo = select('tv-kid-va').value as Modulo
  if (!/^\d{2,25}$/.test(n) && !/^\d{1,24}-$/.test(n))
    return msg('tv-kid-v', 'tv-bad', t('kidNeed'))
  const ok = validateKid(n, modulo)
  msg(
    'tv-kid-v',
    ok ? 'tv-ok' : 'tv-bad',
    t(ok ? 'kidOk' : 'kidBad', { n, a: modulo.toUpperCase() })
  )
}

function kidGenerate() {
  const base = input('tv-kid-base').value.replace(/\D/g, '')
  const modulo = select('tv-kid-ga').value as Modulo
  const lenText = input('tv-kid-len').value.trim()
  const length = lenText ? parseInt(lenText, 10) : undefined
  if (
    length !== undefined &&
    (!(length >= 2 && length <= 25) || base.length >= length)
  )
    return msg('tv-kid-g', 'tv-bad', t('kidLenTooShort'))
  if (base.length >= 25) return msg('tv-kid-g', 'tv-bad', t('kidNeed'))
  const rows: Row[] = []
  for (let i = 0; i < count(); i++) {
    const kid = generateKid(modulo, { base, length })
    if (kid) rows.push({ kid })
  }
  if (!rows.length) return msg('tv-kid-g', 'tv-bad', t('kidBadCombo'))
  show('tv-kid-g', 'kid', rows, ['kid'])
}

// ── Account number + IBAN ──────────────────────────────────────────────────────

const banks = getBanks()

// The chosen bank and registry number are kept in the address (?bank=…&regnr=…), so a bookmark
// or a shared link opens with the same choice.
function readBankChoice() {
  const params = new URLSearchParams(location.search)
  const bank = banks.find((b) => b.name === params.get('bank'))
  select('tv-acc-bank').value = bank ? bank.name : ''
  fillRegistryNumbers()
  const regnr = params.get('regnr')
  if (bank && regnr && bank.registryNumbers.includes(regnr))
    select('tv-acc-reg').value = regnr
}

function saveBankChoice() {
  const params = new URLSearchParams(location.search)
  const bank = select('tv-acc-bank').value
  const regnr = select('tv-acc-reg').value
  if (bank) params.set('bank', bank)
  else params.delete('bank')
  if (bank && regnr) params.set('regnr', regnr)
  else params.delete('regnr')
  const query = params.toString()
  history.replaceState(
    null,
    '',
    location.pathname + (query ? `?${query}` : '') + location.hash
  )
}

function fillBanks() {
  const el = select('tv-acc-bank')
  for (const bank of banks) el.add(new Option(bank.name, bank.name))
}

function fillRegistryNumbers() {
  const el = select('tv-acc-reg')
  const bank = banks.find((b) => b.name === select('tv-acc-bank').value)
  while (el.options.length > 1) el.remove(1)
  for (const regnr of bank?.registryNumbers ?? [])
    el.add(new Option(regnr, regnr))
  el.value = ''
  el.disabled = !bank || bank.registryNumbers.length < 2
}

function accValidate() {
  const id = 'tv-acc-v'
  const raw = input('tv-acc-in').value
  const r = checkAccountNumberOrIban(raw)
  if (!r.valid) {
    if (r.reason === 'format') return msg(id, 'tv-bad', t('accNeed'))
    if (r.reason === 'iban-check-digits') return msg(id, 'tv-bad', t('ibanBad'))
    return msg(
      id,
      'tv-bad',
      r.fromIban
        ? t('ibanOkAccBad')
        : t('accBad', { n: raw.replace(/[\s.]/g, '') })
    )
  }
  const known = r.bank.bic !== 'N/A'
  const bank = known ? r.bank.bank : t('unknownBank')
  $(id).innerHTML =
    `<div class="tv-ok">${esc(t('accOk'))} — ${esc(bank)}${known ? ' (BIC ' + esc(r.bank.bic) + ')' : ''}</div>` +
    `<div class="tv-sub">${esc(formatAccountNumber(r.account))} · IBAN ${esc(formatIban(r.iban))}</div>`
}

function accGenerate() {
  const bank = select('tv-acc-bank').value
  const regnr = select('tv-acc-reg').value
  const rows: Row[] = []
  for (let i = 0; i < count(); i++) {
    const a = regnr
      ? generateAccountNumber(regnr)
      : bank
        ? generateAccountNumberForBank(bank)
        : generateAccountNumber()
    rows.push({
      account: a.number,
      iban: toIban(a.number),
      bank: a.bank,
      bic: a.bic,
    })
  }
  show('tv-acc-g', 'account', rows, ['account', 'iban', 'bank', 'bic'], (r) => [
    `IBAN <span class="tv-mono">${esc(formatIban(r.iban))}</span> ${copyBtn(r.iban)}`,
    `${esc(r.bank)} · BIC ${esc(r.bic)}`,
  ])
}

// ── Wiring ─────────────────────────────────────────────────────────────────────

const actions: Record<string, () => unknown> = {
  'org-validate': orgValidate,
  'org-generate': orgGenerate,
  'fnr-validate': fnrValidate,
  'fnr-generate': fnrGenerate,
  'kid-validate': kidValidate,
  'kid-generate': kidGenerate,
  'acc-validate': accValidate,
  'acc-generate': accGenerate,
}

document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  const copyButton = target.closest<HTMLButtonElement>('button[data-copy]')
  if (copyButton) return void copy(copyButton)
  const action = target.closest<HTMLElement>('[data-action]')?.dataset.action
  if (action && actions[action]) void actions[action]()
})

// Enter in a field runs the button of its column.
document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement
  if (e.key !== 'Enter' || target.tagName !== 'INPUT') return
  target
    .closest('.tv-col')
    ?.querySelector<HTMLButtonElement>('[data-action]')
    ?.click()
})

$('tv-lang').addEventListener('click', () => {
  lang = lang === 'no' ? 'en' : 'no'
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // private mode: just this visit
  }
  applyLang()
})
input('tv-post').addEventListener('input', () => void postal())
select('tv-acc-bank').addEventListener('change', () => {
  fillRegistryNumbers()
  saveBankChoice()
})
select('tv-acc-reg').addEventListener('change', saveBankChoice)
select('tv-org-sys').addEventListener('change', () => {
  orgSystemChanged()
  $('tv-org-g').innerHTML = ''
})
select('tv-fnr-sys').addEventListener('change', () => {
  fnrSystemChanged()
  $('tv-fnr-g').innerHTML = ''
})
select('tv-fnr-type').addEventListener('change', fnrSystemChanged)

input('tv-fnr-date').max = new Date().toISOString().slice(0, 10)
fillBanks()
readBankChoice()
applyLang()
fnrSystemChanged()
orgSystemChanged()
