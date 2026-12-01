import { h } from '../dom.js';
import { SECTORS, LEGAL_FORMS } from '../model.js';
import { registration, dpo, breachImpact, findings } from '../pdpa.js';
import { score, level, LEVEL_LABEL, matrix, topRisks } from '../risk.js';
import { checklistScore } from '../checklist.js';
import { roundScore, latest } from '../assess.js';

const STATUS = {
  yes: ['Required', 'pill-bad'],
  likely: ['Likely required', 'pill-warn'],
  check: ['Check', 'pill-warn'],
  grey: ['Grey area', 'pill-warn'],
  no: ['Not required', 'pill-ok'],
};

const label = (list, k) => (list.find(([x]) => x === k) || [, k])[1];
const pill = (status) => h('span', { class: `pill ${STATUS[status][1]}` }, STATUS[status][0]);

export function renderDashboard(root, biz, checklistItems = [], controls = []) {
  const lastVerified = latest(biz.assessments, 'verified');
  const secScore = lastVerified ? roundScore(lastVerified, controls).overall : null;
  const p = biz.profile;
  const reg = registration(p);
  const d = dpo(biz.dataSets);
  const open = biz.risks.filter((r) => r.status !== 'done');
  const serious = open.filter((r) => ['critical', 'high'].includes(level(score(r)))).length;
  const people = d.people.low === d.people.high ? d.people.low.toLocaleString('en-MY') : `${d.people.low.toLocaleString('en-MY')}–${d.people.high.toLocaleString('en-MY')}`;
  const f = findings(biz);

  root.append(
    h('div', { class: 'section-head' },
      h('div', {},
        h('h2', {}, p.name, p.fictional ? h('span', { class: 'badge' }, 'Fictional example') : null),
        h('p', { class: 'help' }, [label(SECTORS, p.sector), label(LEGAL_FORMS, p.legalForm), p.location, p.staff ? `${p.staff} staff` : ''].filter(Boolean).join(' · ')),
      ),
      h('div', { class: 'actions no-print' }, h('button', { type: 'button', onclick: () => window.print() }, 'Print report')),
    ),
    overview(biz, { secScore, lastVerified, checklistPct: checklistScore(checklistItems, biz).percent, open, serious }),
    h('div', { class: 'stats' },
      stat(biz.assets.length, 'devices', '#/assets'),
      stat(biz.accounts.length, 'online accounts', '#/accounts'),
      stat(people, 'people whose data is held (data sets may overlap)', '#/data'),
      stat(serious, 'high or critical open risks', '#/risks', serious > 0),
      stat(biz.breaches.filter((b) => b.status === 'open').length, 'open breaches in the register', '#/breaches', biz.breaches.some((b) => b.status === 'open')),
    ),

    h('section', { class: 'card' },
      h('h3', {}, 'PDPA duties'),
      h('p', { class: 'help' }, 'Worked out from the profile and the personal data list. An indication to start from, not legal advice. See docs/pdpa-summary.md.'),
      h('div', { class: 'duty' }, h('div', { class: 'duty-head' }, h('strong', {}, 'Register with JPDP'), pill(reg.status)),
        h('p', {}, reg.reason, reg.fee ? ` Fee: RM${reg.fee} a year.` : ''), h('p', { class: 'source' }, reg.source)),
      h('div', { class: 'duty' }, h('div', { class: 'duty-head' }, h('strong', {}, 'Appoint a Data Protection Officer'), pill(d.status)),
        h('ul', {}, d.reasons.map((r) => h('li', {}, r))), h('p', { class: 'source' }, d.source)),
      h('div', { class: 'duty' }, h('div', { class: 'duty-head' }, h('strong', {}, 'If this data is breached')),
        biz.dataSets.length ? h('div', { class: 'table-wrap' }, h('table', {},
          h('thead', {}, h('tr', {}, h('th', {}, 'Data set'), h('th', {}, 'People'), h('th', {}, 'Tell JPDP (72 h)'), h('th', {}, 'Tell the people (7 days)'), h('th', {}, 'Why'))),
          h('tbody', {}, biz.dataSets.map((ds) => {
            const b = breachImpact(ds);
            return h('tr', {},
              h('td', { 'data-label': 'Data set' }, ds.name),
              h('td', { 'data-label': 'People' }, (ds.count || 0).toLocaleString('en-MY')),
              h('td', { 'data-label': 'Tell JPDP' }, yn(b.notifyCommissioner)),
              h('td', { 'data-label': 'Tell the people' }, yn(b.notifyIndividuals)),
              h('td', { 'data-label': 'Why' }, b.reasons.join('; ') || 'Not sensitive, financial or ID data, and under 1,000 people'));
          })),
        )) : h('p', { class: 'empty' }, 'Add personal data sets to see this.'),
        h('p', { class: 'source' }, 'Every breach, notified or not, goes in the breach register for at least 2 years. ', 'JPDP Guideline on Data Breach Notification (25 Feb 2025)')),
    ),

    h('section', { class: 'card' },
      h('h3', {}, 'Quick findings from the inventory'),
      f.length ? h('ul', { class: 'findings' }, f.map((x) => h('li', {},
        h('a', { href: `#/controls/${x.control}`, class: 'ctl' }, x.control), ' ',
        h('strong', {}, `${x.text} (${x.items.length})`), ': ', x.items.join(', ')))) : h('p', { class: 'empty' }, 'No quick findings. Add devices, accounts and data first.'),
    ),

    h('section', { class: 'card' },
      h('h3', {}, 'Risks'),
      h('div', { class: 'risk-layout' }, heatmap(open), topTable(open)),
    ),
  );
}

// Readiness overview, in the pattern compliance tools use: one ring for overall
// readiness, a bar per area, and a short list of what to do next.
function overview(biz, { secScore, lastVerified, checklistPct, open, serious }) {
  const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);
  const fixes = biz.fixes || [];
  const areas = [
    ['Security controls', secScore, lastVerified ? `verified (${lastVerified.name})` : 'not assessed yet', '#/assessment'],
    ['PDPA checklist', checklistPct, 'items in place', '#/checklist'],
    ['Risks treated', pct(biz.risks.length - open.length, biz.risks.length), biz.risks.length ? `${biz.risks.length - open.length} of ${biz.risks.length} closed` : 'no risks recorded', '#/risks'],
    ['Fixes done', pct(fixes.filter((f) => f.status === 'done').length, fixes.length), fixes.length ? `${fixes.filter((f) => f.status === 'done').length} of ${fixes.length} done` : 'no fixes planned', '#/actions'],
  ];
  const known = areas.map((a) => a[1]).filter((v) => v !== null);
  const overall = known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null;

  const ring = h('div', { class: 'ring', role: 'img', 'aria-label': overall === null ? 'Readiness not yet measured' : `Overall readiness ${overall}%` },
    h('div', { class: 'ring-inner' }, h('span', { class: 'ring-value' }, overall === null ? '–' : `${overall}%`), h('span', { class: 'ring-label' }, overall === null ? 'readiness' : `readiness · ${status(overall)}`)));
  paint(ring, overall ?? 0);

  return h('div', { class: 'overview' },
    h('section', { class: 'card readiness' },
      ring,
      h('div', {}, h('h3', {}, 'Overall readiness'),
        h('p', { class: 'help' }, `Average of the ${known.length || 'four'} areas with data.`))),
    h('section', { class: 'card' },
      h('h3', {}, 'Progress by area'),
      h('ul', { class: 'progress-list' }, areas.map(([name, value, detail, href]) => {
        const m = h('div', { class: 'meter', role: 'img', 'aria-label': `${name} ${value ?? 0}%` });
        paint(m, value ?? 0);
        return h('li', { class: 'progress-row' },
          h('div', { class: 'progress-top' }, h('a', { href }, name), h('span', {}, value === null ? '–' : `${value}% · ${status(value)}`)),
          m, h('small', { class: 'help' }, detail));
      }))),
    h('section', { class: 'card' },
      h('h3', {}, 'Next steps'),
      nextSteps(biz, { secScore, lastVerified, checklistPct, open, serious })),
  );
}

// A word for each fill colour, so status is never shown by colour alone
// ("good" green must not be mistaken for the green theme accent).
function status(v) {
  return v < 40 ? 'low' : v < 70 ? 'partly' : 'good';
}

// Sets the fill without an inline style attribute (blocked by the CSP).
function paint(el, value) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  el.style.setProperty('--p', String(v));
  el.style.setProperty('--c', v < 40 ? 'var(--gap-fill)' : v < 70 ? 'var(--warn-fill)' : 'var(--ok-fill)');
}

function nextSteps(biz, { lastVerified, checklistPct, open }) {
  const steps = [];
  for (const r of topRisks(open).filter((x) => ['critical', 'high'].includes(level(score(x)))).slice(0, 3)) {
    steps.push(['bad', `Treat risk: ${r.title}`, `${LEVEL_LABEL[level(score(r))]} risk`, '#/risks']);
  }
  for (const b of biz.breaches.filter((x) => x.status === 'open').slice(0, 1)) {
    steps.push(['bad', `Close breach: ${b.title}`, 'Check whether JPDP must be told within 72 hours', '#/breaches']);
  }
  for (const f of (biz.fixes || []).filter((x) => x.status !== 'done').slice(0, 2)) {
    steps.push(['warn', `Fix: ${f.title}`, f.controls ? `Controls ${f.controls}` : 'From the action plan', '#/actions']);
  }
  if (!lastVerified) steps.push(['warn', 'Run a verified gap assessment', 'Check each control against evidence, not just answers', '#/assessment']);
  if (checklistPct < 100) steps.push(['', 'Work through the PDPA checklist', `${checklistPct}% in place so far`, '#/checklist']);
  if (!steps.length) return h('p', { class: 'empty' }, 'Nothing urgent. Keep the inventory up to date.');
  return h('ul', { class: 'next-steps' }, steps.slice(0, 6).map(([tone, title, detail, href]) =>
    h('li', {}, h('span', { class: `dot ${tone}`, 'aria-hidden': 'true' }),
      h('span', {}, h('a', { href }, title), h('small', {}, detail)))));
}

function stat(value, text, href, alert = false) {
  return h('a', { class: `stat${alert ? ' stat-alert' : ''}`, href }, h('span', { class: 'stat-value' }, String(value)), h('span', { class: 'stat-label' }, text));
}

function yn(v) {
  return h('span', { class: `pill ${v ? 'pill-bad' : 'pill-ok'}` }, v ? 'Yes' : 'No');
}

function heatmap(risks) {
  const g = matrix(risks);
  const rows = [];
  for (let i = 4; i >= 0; i--) {
    rows.push(h('tr', {}, h('th', { scope: 'row' }, String(i + 1)),
      g[i].map((n, j) => h('td', { class: `heat heat-${level((i + 1) * (j + 1))}`, title: `Impact ${i + 1}, likelihood ${j + 1}: ${n} risk(s)` }, n ? String(n) : ''))));
  }
  return h('figure', { class: 'heatmap' },
    h('table', {}, h('tbody', {}, rows, h('tr', {}, h('th', {}), [1, 2, 3, 4, 5].map((n) => h('th', { scope: 'col' }, String(n)))))),
    h('figcaption', {}, 'Open risks by impact (up) and likelihood (across)'));
}

function topTable(risks) {
  const top = topRisks(risks);
  if (!top.length) return h('p', { class: 'empty' }, 'No open risks.');
  return h('div', { class: 'table-wrap' }, h('table', {},
    h('thead', {}, h('tr', {}, h('th', {}, 'Top open risks'), h('th', {}, 'Score'), h('th', {}, 'Controls'))),
    h('tbody', {}, top.map((r) => h('tr', {},
      h('td', { 'data-label': 'Risk' }, r.title),
      h('td', { 'data-label': 'Score' }, scorePill(r)),
      h('td', { 'data-label': 'Controls' }, r.controls || '–')))),
  ));
}

export function scorePill(r) {
  const s = score(r);
  const l = level(s);
  return h('span', { class: `pill heat-${l}` }, `${s} ${LEVEL_LABEL[l]}`);
}
