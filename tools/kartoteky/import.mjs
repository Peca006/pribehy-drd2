// Import revizní tabulky (ODS z tabulka.mjs, upravené recenzentem) do rucni-stitky.json.
// Bez --zapsat jen vypíše rozdíly. Porovnává se se stavem z doby vytvoření tabulky (<název>.zaklad.json),
// takže pozdější změny dat se neberou jako úpravy recenzenta.
// Spuštění: node tools/kartoteky/import.mjs <tabulka.ods> [--zaklad=soubor.json] [--zapsat]; potom export.mjs a publikace.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MECHANISM, DOMAIN, SUBJECT, TARGET_KIND, ATTRIBUTE, RESOURCE } from './slovnik.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Použití: node tools/kartoteky/import.mjs <tabulka.ods> [--zaklad=soubor.json] [--zapsat]');
  process.exit(1);
}
const write = process.argv.includes('--zapsat');
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const current = readJson(resolve(root, 'reference/work/kartoteky-karty.json'));
const snapshot = process.argv.find((a) => a.startsWith('--zaklad='))?.slice(9) ?? file.replace(/\.ods$/i, '.zaklad.json');
const hasSnapshot = existsSync(snapshot);
const base = hasSnapshot ? readJson(snapshot) : current;
const byId = new Map(base.map((c) => [c.id, c]));
const currentById = new Map(current.map((c) => [c.id, c]));
const skillNames = new Set(current.filter((c) => c.type === 'skill').map((c) => c.name));

const errors = [];
const changes = new Map(); // id → { card, patch, lines }
const notes = [];

// ---- čtení ODS ----
function unzip(buf, wanted) {
  let p = buf.lastIndexOf(Buffer.from('PK\x05\x06'));
  const count = buf.readUInt16LE(p + 10);
  p = buf.readUInt32LE(p + 16);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nameLen = buf.readUInt16LE(p + 28);
    const extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32), at = buf.readUInt32LE(p + 42);
    if (buf.toString('utf8', p + 46, p + 46 + nameLen) === wanted) {
      const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28);
      const data = buf.subarray(start, start + size);
      return (method === 8 ? inflateRawSync(data) : data).toString('utf8');
    }
    p += 46 + nameLen + extra + comment;
  }
  throw new Error(`V souboru chybí ${wanted} – je to opravdu ODS?`);
}

const unesc = (s) => s.replace(/&(amp|lt|gt|quot|apos|#x[0-9a-f]+|#\d+);/gi, (m, e) => {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e];
  return named ?? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
});
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

// Listy jako pole řádků s texty buněk. Komentáře (office:annotation) se přeskakují.
function sheets(xml) {
  const out = new Map();
  let rows, row, rowRepeat, paragraphs, repeat, text, skip = 0;
  const pushCell = () => {
    const value = paragraphs.join('\n').trim();
    for (let i = 0; i < (value ? repeat : Math.min(repeat, 100)); i++) row.push(value);
  };
  for (const [token] of xml.matchAll(/<[^>]+>|[^<]+/g)) {
    if (token[0] !== '<') {
      if (!skip && text !== undefined) text += unesc(token);
      continue;
    }
    const closing = token[1] === '/', empty = token.endsWith('/>');
    const name = token.match(/^<\/?([^\s/>]+)/)[1];
    if (name === 'office:annotation') { if (!empty) skip += closing ? -1 : 1; continue; }
    if (skip) continue;
    if (name === 'table:table' && !closing) out.set(unesc(attr(token, 'table:name')), (rows = []));
    else if (name === 'table:table-row') {
      if (!closing) { row = []; rowRepeat = Number(attr(token, 'table:number-rows-repeated') ?? 1); }
      if (closing || empty) if (row.some(Boolean)) for (let i = 0; i < Math.min(rowRepeat, 100); i++) rows.push(row);
    } else if (name === 'table:table-cell' || name === 'table:covered-table-cell') {
      if (!closing) { paragraphs = []; repeat = Number(attr(token, 'table:number-columns-repeated') ?? 1); }
      if (closing || empty) pushCell();
    } else if (name === 'text:p') {
      if (closing) { paragraphs.push(text); text = undefined; } else if (empty) paragraphs.push(''); else text = '';
    } else if (text !== undefined && !closing) {
      if (name === 'text:s') text += ' '.repeat(Number(attr(token, 'text:c') ?? 1));
      else if (name === 'text:tab') text += '\t';
      else if (name === 'text:line-break') text += '\n';
    }
  }
  return out;
}

const book = sheets(unzip(readFileSync(file), 'content.xml'));
function records(sheet) {
  const rows = book.get(sheet);
  if (!rows) { errors.push(`Chybí list „${sheet}“.`); return []; }
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

// ---- převod popisků zpět na id ----
const fold = (s) => s.trim().toLocaleLowerCase('cs').replace(/\s+/g, ' ');
const reverse = (dict) => new Map(Object.entries(dict).map(([id, v]) => [fold(v.cs ?? v), id]));
const R = { mechanism: reverse(MECHANISM), subject: reverse(SUBJECT), attribute: reverse(ATTRIBUTE) };
const same = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());

// Seznam oddělený čárkou; názvy mohou samy obsahovat závorky, ale čárku ne.
function list(value, map, where, what) {
  const ids = [];
  for (const item of value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean)) {
    const id = map.get(fold(item));
    if (id) ids.push(id); else errors.push(`${where}: neznámá hodnota „${item}“ ve sloupci ${what}.`);
  }
  return [...new Set(ids)];
}
const RESOURCE_WORDS = [['body', /^t[ěe]l/], ['soul', /^du[šs]/], ['influence', /^vliv/], ['material', /^surovin/]];
function cost(value, where) {
  if (/^(bez aktivace)?$/i.test(value.trim())) return [];
  return value.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean).flatMap((item) => {
    const m = item.match(/^(\d+)\s+(\p{L}+)$/u) ?? item.match(/^(\p{L}+):\s*(\d+)$/u)?.map((v, i, a) => [v, a[2], a[1]][i]);
    const resource = m && RESOURCE_WORDS.find(([, re]) => re.test(fold(m[2])))?.[0];
    if (!resource) { errors.push(`${where}: nečitelná cena aktivace „${item}“ (očekávám např. „1 ${RESOURCE.soul}“ nebo „bez aktivace“).`); return []; }
    return [{ resource, amount: Number(m[1]) }];
  });
}
const costKey = (a) => (a ?? []).map((x) => `${x.resource}:${x.amount}`);
const show = (v) => (Array.isArray(v) ? v.map((x) => x.name ?? x).join(', ') || '—' : v || '—');
const label = (dict, v) => (Array.isArray(v) ? v.map((i) => dict[i]?.cs ?? i) : (dict[v]?.cs ?? dict[v] ?? v));

function entry(card) {
  if (!changes.has(card.id)) changes.set(card.id, { card, patch: {}, lines: [] });
  return changes.get(card.id);
}
function change(card, key, value, description) {
  const e = entry(card);
  e.patch[key] = value;
  e.lines.push(description);
  if (hasSnapshot && JSON.stringify(currentById.get(card.id)?.[key]) !== JSON.stringify(card[key])) {
    e.lines.push(`  POZOR: ${key} se od vytvoření tabulky změnil i u nás; platit bude hodnota z tabulky.`);
  }
}

function lookup(rec, sheet, seen) {
  const id = rec['id (neměnit)']?.trim();
  if (!id) { errors.push(`List ${sheet}: řádek „${rec['Název']}“ nemá id.`); return null; }
  const card = byId.get(id);
  if (!card || !currentById.has(id)) { errors.push(`List ${sheet}: neznámé id „${id}“.`); return null; }
  if (seen) {
    if (seen.has(id)) { errors.push(`List ${sheet}: id „${id}“ je tam dvakrát.`); return null; }
    seen.add(id);
  }
  return card;
}

// ---- listy ZS a Dovednosti ----
function flagged(rec, dict, card, sheet) {
  const ids = [];
  for (const [id, v] of Object.entries(dict)) {
    const value = rec[v.cs];
    if (value === undefined) { errors.push(`List ${sheet}: chybí sloupec „${v.cs}“.`); return null; }
    if (/^x$/i.test(value)) ids.push(id);
    else if (value) errors.push(`${card.name}: ve sloupci ${v.cs} čekám „x“ nebo prázdno, je tam „${value}“.`);
  }
  return ids;
}
for (const sheet of ['ZS', 'Dovednosti']) {
  const seen = new Set();
  for (const rec of records(sheet)) {
    const card = lookup(rec, sheet, seen);
    if (!card) continue;
    for (const [key, dict, title] of [['domain', DOMAIN, 'doména'], ['targetKind', TARGET_KIND, 'cíl']]) {
      const ids = flagged(rec, dict, card, sheet);
      if (ids && !same(ids, card[key])) change(card, key, ids, `${title}: ${show(label(dict, card[key]))} → ${show(label(dict, ids))}`);
    }
    const attribute = (column, key) => {
      const value = (rec[column] ?? '').trim();
      const id = value ? R.attribute.get(fold(value)) : null;
      if (value && !id) errors.push(`${card.name}: neznámý ${column} „${value}“.`);
      else if (id !== (card[key] ?? null)) change(card, key, id, `${column.toLowerCase()}: ${show(ATTRIBUTE[card[key]])} → ${show(ATTRIBUTE[id])}`);
    };
    attribute('Atribut', 'attribute');
    if (sheet === 'ZS') {
      for (const [key, dict, column] of [['subject', SUBJECT, 'Předmět'], ['mechanism', MECHANISM, 'Mechanismy']]) {
        const ids = list(rec[column] ?? '', R[key], card.name, column);
        if (!same(ids, card[key])) change(card, key, ids, `${column.toLowerCase()}: ${show(label(dict, card[key]))} → ${show(label(dict, ids))}`);
      }
      // oddělovač je středník; čárka jen u položky, která jako celek žádnou dovedností není
      const names = (rec['Související dovednost'] ?? '').split(/[;\n]+/).map((s) => s.trim()).filter(Boolean)
        .flatMap((n) => (skillNames.has(n) ? [n] : n.split(',').map((s) => s.trim()).filter(Boolean)));
      const unknown = names.filter((n) => !skillNames.has(n));
      for (const n of unknown) errors.push(`${card.name}: dovednost „${n}“ neznám.`);
      const before = (card.relatedSkill ?? []).map((s) => s.name);
      if (!unknown.length && !same(names, before)) change(card, 'relatedSkill', names, `související dovednost: ${show(before)} → ${show(names)}`);
    } else {
      attribute('Cílový atribut', 'targetAttribute');
      const env = list(rec['Prostředí'] ?? '', new Map([['divočina', 'wilderness'], ['město', 'city']]), card.name, 'Prostředí');
      if (!same(env, card.environment)) change(card, 'environment', env, `prostředí: ${show(card.environment)} → ${show(env)}`);
    }
    if (rec['Poznámka / návrh']) notes.push(`${card.name}: ${rec['Poznámka / návrh']}`);
  }
}

// ---- list Části ----
for (const rec of records('Části')) {
  const card = lookup(rec, 'Části');
  if (!card) continue;
  const n = Number(rec['Část']) - 1;
  const part = card.parts?.[n];
  if (!part) { errors.push(`${card.name}: část ${rec['Část']} neexistuje.`); continue; }
  const where = `${card.name}, část ${n + 1}`;
  const patch = {};
  const mechanism = list(rec['Mechanismy'] ?? '', R.mechanism, where, 'Mechanismy');
  if (!same(mechanism, part.mechanism)) patch.mechanism = mechanism;
  const activationCost = cost(rec['Cena aktivace'] ?? '', where);
  if (!same(costKey(activationCost), costKey(part.activationCost))) patch.activationCost = activationCost;
  for (const [column, key] of [['Podmínka', 'condition'], ['Upřesnění', 'note']]) {
    const value = (rec[column] ?? '').trim();
    if (value !== (part[key] ?? '').trim()) patch[key] = value;
  }
  if (rec['Poznámka / návrh']) notes.push(`${where}: ${rec['Poznámka / návrh']}`);
  if (!Object.keys(patch).length) continue;
  const e = entry(card);
  (e.patch.parts ??= {})[n] = patch;
  for (const [key, value] of Object.entries(patch)) {
    const text = (v) => (key === 'mechanism' ? show(label(MECHANISM, v)) : key === 'activationCost' ? v?.map((x) => `${x.amount} ${RESOURCE[x.resource]}`).join(', ') || 'bez aktivace' : show(v));
    e.lines.push(`část ${n + 1}, ${{ mechanism: 'mechanismy', activationCost: 'cena', condition: 'podmínka', note: 'upřesnění' }[key]}: ${text(part[key])} → ${text(value)}`);
  }
}

// Souhrnné hodnoty karty podle upravených částí (a u karty o jedné části i naopak).
for (const { card, patch, lines } of changes.values()) {
  const parts = (card.parts ?? []).map((p, i) => ({ ...p, ...patch.parts?.[i] }));
  const touched = (key) => Object.values(patch.parts ?? {}).some((p) => p[key] !== undefined);
  if (touched('activationCost')) {
    const all = parts.flatMap((p) => p.activationCost ?? []);
    patch.activationCost = [...new Map(all.map((x) => [`${x.resource}:${x.amount}`, x])).values()];
  }
  if (touched('mechanism') && !patch.mechanism) patch.mechanism = [...new Set(parts.flatMap((p) => p.mechanism))];
  else if (patch.mechanism && parts.length > 1 && !touched('mechanism')) lines.push('  POZOR: karta má víc částí; mechanismy upravte i na listu Části.');
}

// ---- výstup ----
for (const { card, lines } of changes.values()) console.log(`${card.name} (${card.type === 'skill' ? 'dovednost' : 'ZS'})\n${lines.map((l) => `  ${l}`).join('\n')}`);
if (notes.length) console.log(`\nPoznámky recenzenta (nezapisují se):\n${notes.map((n) => `  ${n}`).join('\n')}`);
if (errors.length) console.log(`\nChyby:\n${errors.map((e) => `  ${e}`).join('\n')}`);
console.log(`\nUpravených karet: ${changes.size}, poznámek: ${notes.length}, chyb: ${errors.length}`);
if (!hasSnapshot) console.log('Bez souboru se základem: porovnáno s aktuálními daty.');

if (!write) console.log('Nic se nezapsalo (zápis: --zapsat).');
else if (errors.length) {
  console.log('Nic se nezapsalo: nejdřív opravte chyby.');
  process.exitCode = 1;
} else if (changes.size) {
  const target = resolve(here, 'rucni-stitky.json');
  const raw = readFileSync(target, 'utf8');
  const manual = JSON.parse(raw);
  for (const { card, patch } of changes.values()) {
    const old = manual[card.name] ?? {};
    const parts = { ...old.parts };
    for (const [i, p] of Object.entries(patch.parts ?? {})) parts[i] = { ...parts[i], ...p };
    manual[card.name] = { ...old, ...patch, ...(Object.keys(parts).length ? { parts } : {}) };
  }
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  writeFileSync(target, (JSON.stringify(manual, null, 1) + (raw.endsWith('\n') ? '\n' : '')).replace(/\n/g, eol));
  console.log(`Zapsáno do ${target}. Teď spusťte export.mjs a publikace.mjs.`);
}
