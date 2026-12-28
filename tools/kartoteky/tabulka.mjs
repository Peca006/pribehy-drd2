// Tabulka k lidské revizi štítků (ODS): listy Návod, ZS, Dovednosti, Části, Karta ZS, Karta dovednost, Číselníky.
// Bez maker; prohlížeč karty tvoří jen vzorce. ODS (ZIP s XML) zapisuje sám.
// Spuštění: node tools/kartoteky/tabulka.mjs [--vzorek]   (po export.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MECHANISM, DOMAIN, SUBJECT, TARGET_KIND, ATTRIBUTE, RESOURCE } from './slovnik.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const work = resolve(root, 'reference/work');
const cards = JSON.parse(readFileSync(resolve(work, 'kartoteky-karty.json'), 'utf8'));
const sample = process.argv.includes('--vzorek');

const SAMPLE = [
  // karty, které zmínil Fafrin, a jim blízké
  'bezny-boj-zblizka', 'sebeduvera', 'jizdni-boj-zblizka', 'boj-zblizka-proti-nezivym',
  'carovne-napoje', 'vyrobce-elixiru', 'posileni-elixiru', 'zlodeji-tel',
];
const SAMPLE_SIZE = { zs: 14, skill: 6 };
function pick(type) {
  const all = cards.filter((c) => c.type === type);
  if (!sample) return all;
  const chosen = all.filter((c) => SAMPLE.includes(c.id));
  // doplnění rovnoměrně napříč sadou, ať je vidět různorodost
  const rest = all.filter((c) => !chosen.includes(c));
  const need = SAMPLE_SIZE[type] - chosen.length;
  for (let i = 0; i < need; i++) chosen.push(rest[Math.floor((i * rest.length) / need)]);
  return all.filter((c) => chosen.includes(c));
}
const zs = pick('zs');
const skills = pick('skill');

const ORIGIN = { 'class-basic': 'základní povolání', 'class-advanced': 'pokročilé povolání', race: 'rasa', bestiary: 'Bestiář', common: 'společná' };
const ENV = { wilderness: 'Divočina', city: 'Město' };
const names = (dict, ids = []) => ids.map((i) => dict[i]?.cs ?? (dict === MECHANISM ? MECHANISM['special-effect'].cs : i)).join(', ');
const cost = (a = []) => (a.length ? [...new Set(a.map((x) => `${x.amount} ${RESOURCE[x.resource]}`))].join(', ') : 'bez aktivace');
const plain = (s = '') => s.replace(/\*+/g, '').replace(/^_+|_+$/gm, '').trim();

// ---- sloupce ----
const flags = (dict, key, group) => Object.entries(dict).map(([id, v]) => ({ title: v.cs, width: 1.7, group, choices: ['x'], get: (c) => (c[key]?.includes(id) ? 'x' : '') }));
const head = [
  { title: 'id (neměnit)', width: 3.5, style: 'id', get: (c) => c.id },
  { title: 'Název', width: 4.5, style: 'name', get: (c) => c.name },
  { title: 'Původ', width: 3, get: (c) => ORIGIN[c.origin.kind] ?? c.origin.kind },
  { title: 'Povolání / rasa', width: 3, get: (c) => c.origin.name ?? '' },
  { title: 'Atribut', width: 1.8, choices: Object.values(ATTRIBUTE), get: (c) => ATTRIBUTE[c.attribute] ?? '' },
];
const domains = flags(DOMAIN, 'domain', 'Doména');
const targets = flags(TARGET_KIND, 'targetKind', 'Cíl');
const textCol = { title: 'Text', width: 14, get: (c) => [plain(c.flavor), plain(c.text)].filter(Boolean).join('\n') };
const note = { title: 'Poznámka / návrh', width: 7, style: 'note', get: () => '' };
const zsCols = [...head, ...domains, ...targets,
  { title: 'Předmět', width: 3, get: (c) => names(SUBJECT, c.subject) },
  { title: 'Mechanismy', width: 4.5, get: (c) => names(MECHANISM, c.mechanism) },
  { title: 'Aktivace (viz list Části)', width: 3, style: 'id', get: (c) => cost(c.activationCost) },
  { title: 'Související dovednost', width: 4, get: (c) => (c.relatedSkill ?? []).map((s) => s.name).join('; ') }, // středník: názvy dovedností obsahují čárky
  textCol, note];
const skillCols = [...head, ...domains, ...targets,
  { title: 'Prostředí', width: 2, get: (c) => (c.environment ?? []).map((e) => ENV[e] ?? e).join(', ') },
  { title: 'Cílový atribut', width: 2, choices: Object.values(ATTRIBUTE), get: (c) => ATTRIBUTE[c.targetAttribute] ?? '' },
  textCol, note];
const parts = zs.flatMap((c) => (c.parts ?? []).map((p, i) => ({ c, p, n: i + 1 })));
const partCols = [
  { title: 'id (neměnit)', width: 3.5, style: 'id', get: (r) => r.c.id },
  { title: 'Název', width: 4.5, style: 'name', get: (r) => r.c.name },
  { title: 'Část', width: 1.2, style: 'id', get: (r) => String(r.n) },
  { title: 'Mechanismy', width: 6, get: (r) => names(MECHANISM, r.p.mechanism) },
  { title: 'Podmínka', width: 4, get: (r) => r.p.condition ?? '' },
  { title: 'Cena aktivace', width: 4, get: (r) => cost(r.p.activationCost) },
  { title: 'Upřesnění', width: 6, get: (r) => r.p.note ?? '' },
  note,
];

// ---- zápis ODS ----
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colName = (i) => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
const paragraphs = (v) => String(v).split('\n').map((l) => `<text:p>${esc(l)}</text:p>`).join('');
const cell = (v, style = 'wrap', extra = '') => `<table:table-cell table:style-name="${style}"${extra}${v === '' ? '/>' : ` office:value-type="string">${paragraphs(v)}</table:table-cell>`}`;
const formula = (f, style = 'wrap') => `<table:table-cell table:style-name="${style}" table:formula="of:=${esc(f)}" office:value-type="string"/>`;

const widths = new Map();
const colStyle = (cm) => { const n = `co${String(cm).replace('.', '_')}`; widths.set(n, cm); return n; };
const validations = [];
const validation = (choices) => {
  const list = choices.map((c) => `"${c}"`).join(';');
  let v = validations.find((x) => x.list === list);
  if (!v) validations.push((v = { name: `val${validations.length + 1}`, list }));
  return v.name;
};
const filters = [];
const frozen = [];

function dataSheet(name, cols, rows) {
  filters.push(`<table:database-range table:name="f${filters.length}" table:target-range-address="'${name}'.A1:'${name}'.${colName(cols.length - 1)}${rows.length + 1}" table:display-filter-buttons="true"/>`);
  frozen.push({ name, x: 2, y: 1 });
  const columns = cols.map((c) => `<table:table-column table:style-name="${colStyle(c.width)}"/>`).join('');
  const header = cols.map((c) => cell(c.title, c.group === 'Doména' ? 'hdom' : c.group === 'Cíl' ? 'htar' : 'hdr')).join('');
  const body = rows.map((r) => `<table:table-row table:style-name="rauto">${cols.map((c) => cell(c.get(r), c.choices?.[0] === 'x' ? 'flag' : c.style ?? 'wrap', c.choices ? ` table:content-validation-name="${validation(c.choices)}"` : '')).join('')}</table:table-row>`).join('');
  return `<table:table table:name="${name}">${columns}<table:table-row table:style-name="rhead">${header}</table:table-row>${body}</table:table>`;
}

// Prohlížeč jedné karty: výběr názvu v B1, zbytek dotahují vzorce z datového listu.
function cardSheet(title, source, cols, rows) {
  const last = rows.length + 1;
  const nameRange = `[$'${source}'.$B$2:.$B$${last}]`;
  const lookup = (i) => `INDEX([$'${source}'.$${colName(i)}$2:.$${colName(i)}$${last}];MATCH([.$B$1];${nameRange};0))`;
  const value = (i) => `IFERROR(""&${lookup(i)};"")`;
  const group = (g) => cols.map((c, i) => (c.group === g ? `IFERROR(IF(${lookup(i)}="x";"${c.title}   ";"");"")` : null)).filter(Boolean).join('&');
  const line = (label, f) => `<table:table-row table:style-name="rauto">${cell(label, 'label')}${formula(f)}</table:table-row>`;
  const lines = [];
  let grouped = new Set();
  cols.forEach((c, i) => {
    if (i < 2 || c === note) return;
    if (!c.group) lines.push(line(c.title.replace(' (viz list Části)', ''), value(i)));
    else if (!grouped.has(c.group)) { grouped.add(c.group); lines.push(line(c.group, group(c.group))); }
  });
  lines.push(line(note.title, value(cols.indexOf(note))));
  const choose = `<table:table-row table:style-name="rauto">${cell('Vyber kartu →', 'label')}${cell(rows[0]?.name ?? '', 'choose', ` table:content-validation-name="${(validations.push({ name: `val${validations.length + 1}`, range: `[$'${source}'.$B$2:.$B$${last}]` }), validations.at(-1).name)}"`)}</table:table-row>`;
  return `<table:table table:name="${title}"><table:table-column table:style-name="${colStyle(5)}"/><table:table-column table:style-name="${colStyle(22)}"/>${choose}${lines.join('')}</table:table>`;
}

function textSheet(name, lines, width) {
  return `<table:table table:name="${name}"><table:table-column table:style-name="${colStyle(width)}"/>${lines.map((l, i) => `<table:table-row table:style-name="rauto">${cell(l, i ? 'wrap' : 'label')}</table:table-row>`).join('')}</table:table>`;
}

function codebook() {
  const lists = [
    ['Atribut', Object.values(ATTRIBUTE)], ['Doména', Object.values(DOMAIN).map((v) => v.cs)], ['Cíl', Object.values(TARGET_KIND).map((v) => v.cs)],
    ['Předmět', Object.values(SUBJECT).map((v) => v.cs)], ['Mechanismy', Object.values(MECHANISM).map((v) => v.cs)],
    ['Zdroje (cena aktivace)', Object.values(RESOURCE)], ['Prostředí', Object.values(ENV)],
  ];
  const n = Math.max(...lists.map(([, v]) => v.length));
  const rows = Array.from({ length: n }, (_, r) => `<table:table-row>${lists.map(([, v]) => cell(v[r] ?? '')).join('')}</table:table-row>`).join('');
  return `<table:table table:name="Číselníky">${lists.map(([t]) => `<table:table-column table:style-name="${colStyle(t === 'Mechanismy' ? 8 : 4)}"/>`).join('')}<table:table-row>${lists.map(([t]) => cell(t, 'hdr')).join('')}</table:table-row>${rows}</table:table>`;
}

const help = [
  sample ? `Revize štítků kartoték DrD2 – VZOREK (${zs.length} ZS, ${skills.length} dovedností)` : 'Revize štítků kartoték DrD2',
  'Listy ZS a Dovednosti: jeden řádek = jedna karta. Filtrovat a třídit jde tlačítky v záhlaví.',
  'Doména (modré záhlaví) a Cíl (zelené): „x“ znamená, že štítek platí. Chybí-li, doplň x; přebývá-li, smaž.',
  'Předmět a Mechanismy: více hodnot odděluj čárkou; povolené hodnoty jsou na listu Číselníky.',
  'Související dovednost: více hodnot odděluj středníkem (některé názvy dovedností mají čárku).',
  'List Části: karta rozpadlá po částech, tam se opravuje cena aktivace.',
  'Listy Karta ZS a Karta dovednost: v buňce B1 vyber název a uvidíš celou kartu (jen ke čtení).',
  'Cokoli nejasného nebo chybějící hodnotu napiš do sloupce „Poznámka / návrh“.',
  'Sloupec „id“ neměň a řádky nemaž – podle id se opravy přenesou zpět do JSON. Třídit můžeš libovolně.',
];

const tables = [
  textSheet('Návod', help, 26),
  dataSheet('ZS', zsCols, zs),
  dataSheet('Dovednosti', skillCols, skills),
  dataSheet('Části', partCols, parts),
  cardSheet('Karta ZS', 'ZS', zsCols, zs),
  cardSheet('Karta dovednost', 'Dovednosti', skillCols, skills),
  codebook(),
].join('');

const cellStyle = (name, { bg, bold, color, center } = {}) => `<style:style style:name="${name}" style:family="table-cell"><style:table-cell-properties fo:wrap-option="wrap" style:vertical-align="top" fo:border="0.5pt solid #bbbbbb"${bg ? ` fo:background-color="${bg}"` : ''}/>${center ? '<style:paragraph-properties fo:text-align="center"/>' : ''}<style:text-properties fo:font-size="10pt"${bold ? ' fo:font-weight="bold"' : ''}${color ? ` fo:color="${color}"` : ''}/></style:style>`;
const styles = [
  cellStyle('wrap'), cellStyle('name', { bold: true }), cellStyle('id', { color: '#666666', bg: '#eeeeee' }), cellStyle('flag', { center: true, bold: true }),
  cellStyle('note', { bg: '#fff9d6' }), cellStyle('hdr', { bold: true, bg: '#dddddd' }), cellStyle('hdom', { bold: true, bg: '#cfe2f3' }),
  cellStyle('htar', { bold: true, bg: '#d9ead3' }), cellStyle('label', { bold: true }), cellStyle('choose', { bold: true, bg: '#fff2a8' }),
  ...[...widths].map(([n, cm]) => `<style:style style:name="${n}" style:family="table-column"><style:table-column-properties style:column-width="${cm}cm"/></style:style>`),
  '<style:style style:name="rauto" style:family="table-row"><style:table-row-properties style:use-optimal-row-height="true"/></style:style>',
  '<style:style style:name="rhead" style:family="table-row"><style:table-row-properties style:row-height="1.1cm"/></style:style>',
].join('');
const validationXml = validations.map((v) => `<table:content-validation table:name="${v.name}" table:condition="of:cell-content-is-in-list(${esc(v.range ?? v.list)})" table:allow-empty-cell="true"><table:error-message table:message-type="warning" table:display="true"/></table:content-validation>`).join('');

const item = (name, type, value) => `<config:config-item config:name="${name}" config:type="${type}">${value}</config:config-item>`;
const settings = `<office:settings><config:config-item-set config:name="ooo:view-settings"><config:config-item-map-indexed config:name="Views"><config:config-item-map-entry>${item('ViewId', 'string', 'view1')}<config:config-item-map-named config:name="Tables">${frozen
  .map((f) => `<config:config-item-map-entry config:name="${f.name}">${item('HorizontalSplitMode', 'short', 2)}${item('VerticalSplitMode', 'short', 2)}${item('HorizontalSplitPosition', 'int', f.x)}${item('VerticalSplitPosition', 'int', f.y)}${item('ActiveSplitRange', 'short', 3)}${item('PositionLeft', 'int', 0)}${item('PositionRight', 'int', f.x)}${item('PositionTop', 'int', 0)}${item('PositionBottom', 'int', f.y)}</config:config-item-map-entry>`)
  .join('')}</config:config-item-map-named>${item('ActiveTable', 'string', 'Návod')}</config:config-item-map-entry></config:config-item-map-indexed></config:config-item-set></office:settings>`;

const ns = ['office', 'style', 'table', 'text', 'config'].map((n) => `xmlns:${n}="urn:oasis:names:tc:opendocument:xmlns:${n}:1.0"`).join(' ');
const xml = (root, body) => `<?xml version="1.0" encoding="UTF-8"?><office:${root} ${ns} xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" xmlns:ooo="http://openoffice.org/2004/office" office:version="1.2">${body}</office:${root}>`;
const content = xml('document-content', `<office:automatic-styles>${styles}</office:automatic-styles><office:body><office:spreadsheet><table:content-validations>${validationXml}</table:content-validations>${tables}<table:database-ranges>${filters.join('')}</table:database-ranges></office:spreadsheet></office:body>`);
const MIME = 'application/vnd.oasis.opendocument.spreadsheet';
const manifest = `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">${[['/', MIME], ['content.xml', 'text/xml'], ['settings.xml', 'text/xml']]
  .map(([path, type]) => `<manifest:file-entry manifest:full-path="${path}" manifest:media-type="${type}"/>`)
  .join('')}</manifest:manifest>`;

// Minimální ZIP; soubor „mimetype“ musí být první a nekomprimovaný.
function zip(files) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text);
    const stored = name === 'mimetype';
    const packed = stored ? data : deflateRawSync(data);
    const meta = Buffer.alloc(26); // verze, příznaky, metoda, čas, datum, CRC, velikosti, délky
    meta.writeUInt16LE(20, 0);
    meta.writeUInt16LE(0x0800, 2);
    meta.writeUInt16LE(stored ? 0 : 8, 4);
    meta.writeUInt16LE(0x21, 8);
    meta.writeUInt32LE(crc32(data), 10);
    meta.writeUInt32LE(packed.length, 14);
    meta.writeUInt32LE(data.length, 18);
    meta.writeUInt16LE(Buffer.byteLength(name), 22);
    const entry = Buffer.alloc(14); // komentář, disk, atributy, pozice
    entry.writeUInt32LE(offset, 10);
    const head = Buffer.concat([Buffer.from('PK\x03\x04'), meta, Buffer.from(name), packed]);
    local.push(head);
    offset += head.length;
    central.push(Buffer.concat([Buffer.from('PK\x01\x02'), Buffer.from([20, 0]), meta, entry, Buffer.from(name)]));
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(18);
  end.writeUInt16LE(files.length, 4);
  end.writeUInt16LE(files.length, 6);
  end.writeUInt32LE(dir.length, 8);
  end.writeUInt32LE(offset, 12);
  return Buffer.concat([...local, dir, Buffer.from('PK\x05\x06'), end]);
}

// --vystup=cesta: jiný cílový soubor (např. když je ten výchozí otevřený v Calcu)
const target = process.argv.find((a) => a.startsWith('--vystup='))?.slice(9);
const file = resolve(work, target ?? (sample ? 'kartoteky-revize-vzorek.ods' : 'kartoteky-revize.ods'));
// stav dat v okamžiku vytvoření tabulky: import.mjs podle něj pozná, co upravil recenzent
writeFileSync(file.replace(/\.ods$/, '.zaklad.json'), JSON.stringify([...zs, ...skills]));
writeFileSync(file, zip([['mimetype', MIME], ['content.xml', content], ['settings.xml', xml('document-settings', settings)], ['META-INF/manifest.xml', manifest]]));
console.log(`Tabulka: ${file} (ZS ${zs.length}, dovednosti ${skills.length}, částí ${parts.length})`);
