// src/components/DualLineGrowthChart.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { TrendingUp, ArrowUpRight, ArrowDownRight, Scale, Ruler, CircleDot, Calendar, Maximize2, X, RotateCcw, MousePointerClick } from 'lucide-react';
import { evaluateGrowthKMS } from '../utils/kemenkesStandards';
import { zLines } from '../utils/permenkesAntropometri';
import { statusAntropometri } from '../utils/nutritionStatus';

const imt = (m) => (m?.bb > 0 && m?.tb > 0 ? m.bb / ((m.tb / 100) ** 2) : null);

// Satu sumber untuk semua indikator grafik: jenis kelamin + usia menentukan
// kurva resmi Permenkes 2/2020 (BB/U, PB/U-TB/U, BB/PB-BB/TB, IMT/U, LK/U).
const METRICS = [
  { key: 'bb', kind: 'bbu', status: 'bbU', title: 'Berat Badan menurut Usia', short: 'BB/U', unit: 'kg', icon: Scale, tone: 'teal', axis: 'Usia (bulan)', value: (m) => m.bb },
  { key: 'tb', kind: 'tb', status: 'tbU', title: 'Panjang/Tinggi Badan menurut Usia', short: 'TB/U', unit: 'cm', icon: Ruler, tone: 'blue', axis: 'Usia (bulan)', value: (m) => m.tb },
  { key: 'bbtb', kind: 'bbtb', status: 'bbTb', title: 'Berat Badan menurut Panjang/Tinggi', short: 'BB/TB', unit: 'kg', icon: Scale, tone: 'amber', axis: 'Panjang/Tinggi (cm)', value: (m) => m.bb, xValue: (m) => m.tb },
  { key: 'imt', kind: 'imt', status: 'imtU', title: 'Indeks Massa Tubuh menurut Usia', short: 'IMT/U', unit: 'kg/m²', icon: TrendingUp, tone: 'purple', axis: 'Usia (bulan)', value: (m) => imt(m) },
  { key: 'lk', kind: 'lku', status: 'lkU', title: 'Lingkar Kepala menurut Usia', short: 'LK/U', unit: 'cm', icon: CircleDot, tone: 'emerald', axis: 'Usia (bulan)', value: (m) => m.lk }
];

const TONE = {
  teal: { dot: 'bg-teal-600', pill: 'bg-teal-50 text-teal-800 border-teal-200', active: 'bg-teal-700 text-white' },
  blue: { dot: 'bg-blue-600', pill: 'bg-blue-50 text-blue-800 border-blue-200', active: 'bg-blue-600 text-white' },
  amber: { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 border-amber-200', active: 'bg-amber-600 text-white' },
  purple: { dot: 'bg-purple-600', pill: 'bg-purple-50 text-purple-800 border-purple-200', active: 'bg-purple-600 text-white' },
  emerald: { dot: 'bg-emerald-600', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200', active: 'bg-emerald-700 text-white' }
};

const SD_LABELS = ['-3SD', '-2SD', '-1SD', 'Median', '+1SD', '+2SD', '+3SD'];
const SD_COLORS = ['#B91C1C', '#B45309', '#64748B', '#0F766E', '#64748B', '#B45309', '#B91C1C'];

export default function DualLineGrowthChart({ history = [], child = null, onRecordChange = null }) {
  const [metricKey, setMetricKey] = useState('bb');
  const [selectedRecordIndex, setSelectedRecordIndex] = useState(history.length ? history.length - 1 : 0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (history.length) {
      const latest = history.length - 1;
      setSelectedRecordIndex(latest);
      onRecordChange?.(history[latest], latest > 0 ? history[latest - 1] : null);
    }
    // onRecordChange sengaja tidak masuk dependency agar tidak memicu loop pada parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [child?.id, history.length]);

  if (!history.length) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
        Belum ada riwayat pengukuran fisik untuk ditampilkan.
      </div>
    );
  }

  const rows = [...history].sort((a, b) => (a.usia ?? 0) - (b.usia ?? 0));
  const activeIndex = selectedRecordIndex >= 0 && selectedRecordIndex < rows.length ? selectedRecordIndex : rows.length - 1;
  const current = rows[activeIndex];
  const previous = activeIndex > 0 ? rows[activeIndex - 1] : null;
  const growthEval = evaluateGrowthKMS(current.bb, previous?.bb, current.usia);
  const sex = (child?.gender || 'L').toUpperCase() === 'P' ? 'P' : 'L';
  const metric = METRICS.find((item) => item.key === metricKey) || METRICS[0];
  const status = statusAntropometri(current, child?.gender)?.[metric.status];

  const pickRecord = (idx) => {
    setSelectedRecordIndex(idx);
    onRecordChange?.(rows[idx], idx > 0 ? rows[idx - 1] : null);
  };

  const diffBadge = (value, prev, unit, digits = 1) => {
    if (!previous) return <span className="text-[10px] text-slate-400 font-medium">Awal</span>;
    const delta = Number((Number(value || 0) - Number(prev || 0)).toFixed(digits));
    if (delta === 0) return <span className="text-[11px] font-bold text-slate-500">0 {unit}</span>;
    return (
      <span className={`text-[11px] font-bold flex items-center gap-0.5 ${delta > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
        {delta > 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
        {delta > 0 ? '+' : ''}{delta} {unit}
      </span>
    );
  };

  const cards = [
    { label: 'Berat Badan', value: current.bb, unit: 'kg', delta: diffBadge(current.bb, previous?.bb, 'kg', 3), Icon: Scale, tone: 'text-teal-700', pill: 'bg-teal-50 border-teal-200' },
    { label: 'Tinggi Badan', value: current.tb, unit: 'cm', delta: diffBadge(current.tb, previous?.tb, 'cm'), Icon: Ruler, tone: 'text-blue-700', pill: 'bg-blue-50 border-blue-200' },
    { label: 'Lingkar Kepala', value: current.lk, unit: 'cm', delta: diffBadge(current.lk, previous?.lk, 'cm'), Icon: CircleDot, tone: 'text-emerald-700', pill: 'bg-emerald-50 border-emerald-200' },
    { label: 'Lingkar Lengan', value: current.lila, unit: 'cm', delta: diffBadge(current.lila, previous?.lila, 'cm'), Icon: TrendingUp, tone: 'text-purple-700', pill: 'bg-purple-50 border-purple-200' }
  ];

  const chartProps = { metric, rows, sex, status, activeIndex, onPick: pickRecord };

  return (
    <div className="space-y-4">
      <div className="bg-white p-3.5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200/70 flex-shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <label htmlFor="select-periode-pemeriksaan" className="text-xs font-bold text-slate-800 block truncate">Bulan Pemeriksaan Balita</label>
            <p className="text-[11px] text-slate-500 truncate">
              {activeIndex === rows.length - 1 ? 'Menampilkan pemeriksaan terkini' : `Riwayat tanggal ${current.tgl}`}
            </p>
          </div>
        </div>
        <select
          id="select-periode-pemeriksaan"
          value={activeIndex}
          onChange={(e) => pickRecord(Number(e.target.value))}
          className="w-full sm:w-auto min-w-[230px] h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs focus:outline-none focus:border-teal-600"
        >
          {rows.map((item, idx) => (
            <option key={`${item.tgl}-${idx}`} value={idx}>
              {item.tgl} (Usia: {item.usia} bln){idx === rows.length - 1 ? ' • Terbaru' : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ label, value, unit, delta, Icon, tone, pill }) => (
          <div key={label} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${tone}`}>
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{label}</span>
              </span>
              <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border ${pill}`}>{unit}</span>
            </div>
            <div className="text-xl font-black text-slate-900 leading-none">{value ?? '-'}</div>
            <div className="pt-1 border-t border-slate-100">{delta}</div>
          </div>
        ))}
      </div>

      <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold ${growthEval.bg} ${growthEval.color}`}>
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 flex-shrink-0" />
          <div>
            <span className="font-extrabold block text-xs">Evaluasi KMS: {growthEval.status}</span>
            <span className="text-[11px] opacity-90">{growthEval.label}</span>
          </div>
        </div>
        <span className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-white/60">KBM {growthEval.kbmGram}g</span>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar text-[11px] font-bold">
        {METRICS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setMetricKey(item.key)}
            className={`px-3 py-2 rounded-xl whitespace-nowrap transition ${metricKey === item.key ? TONE[item.tone].active : 'bg-white text-slate-600 border border-slate-200'}`}
          >
            {item.short}
          </button>
        ))}
      </div>

      <ChartCard {...chartProps} onExpand={() => setExpanded(true)} />

      {expanded && createPortal(
        <ChartModal
          {...chartProps}
          onClose={() => setExpanded(false)}
          onMetric={(key) => setMetricKey(key)}
          metricKey={metricKey}
        />,
        document.body
      )}
    </div>
  );
}

function niceStep(span, target) {
  const raw = span / target;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const mult = [1, 2, 2.5, 5, 10].find((m) => raw <= m * pow) || 10;
  return mult * pow;
}

// Geometri kurva Permenkes: dipakai inline maupun di layar penuh.
function buildGeometry(metric, rows, sex) {
  const useLength = Boolean(metric.xValue);
  const pairs = rows.map((row, idx) => ({
    row,
    idx,
    x: useLength ? Number(row.tb) : Number(row.usia),
    y: Number(metric.value(row))
  }));
  const points = pairs.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  const ages = rows.map((row) => Number(row.usia)).filter(Number.isFinite);
  const lens = rows.map((row) => Number(row.tb)).filter(Number.isFinite);
  const ageLo = ages.length ? Math.min(...ages) : 0;
  const ageHi = ages.length ? Math.max(...ages) : 12;
  // Sumbu mengikuti data balita itu sendiri, bukan halaman buku KIA. Dulu BB/TB
  // dipaku 45-75 cm sehingga balita >75 cm hilang dari grafik.
  const xMin = useLength
    ? Math.max(45, Math.floor(Math.min(...lens) - 2))
    : Math.max(0, Math.floor(ageLo));
  const xMax = useLength
    ? Math.min(120, Math.max(xMin + 8, Math.ceil(Math.max(...lens) + 2)))
    : Math.min(60, Math.max(xMin + 6, Math.ceil(ageHi + 2)));
  // Tabel BB/PB dipakai <24 bulan, BB/TB dari 24 bulan; ikut usia terakhir balita.
  const refAge = Math.min(60, Math.max(0, Math.round(ageHi)));

  const refs = [];
  if (useLength) {
    for (let len = xMin; len <= xMax; len += 0.5) refs.push({ x: len, z: zLines('bbtb', sex, refAge, len) });
  } else {
    for (let age = xMin; age <= xMax; age += 1) refs.push({ x: age, z: zLines(metric.kind, sex, age) });
  }
  const zValues = refs.flatMap((ref) => ref.z || []).filter(Number.isFinite);
  const values = points.map((point) => point.y);
  const lo = Math.floor(Math.min(...zValues, ...values) - 1);
  const hi = Math.ceil(Math.max(...zValues, ...values) + 1);

  return { points, refs, domain: { x0: xMin, x1: xMax, y0: lo, y1: hi }, useLength };
}

function ChartCard({ metric, rows, sex, status, activeIndex, onPick, onExpand }) {
  const tone = TONE[metric.tone];
  return (
    <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${tone.dot}`} />
          <h4 className="font-extrabold text-slate-900 text-sm truncate">{metric.title}</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${tone.pill}`}>
            {sex === 'L' ? 'Laki-Laki' : 'Perempuan'}
          </span>
          <button
            type="button"
            onClick={onExpand}
            className="h-8 pl-2 pr-2.5 rounded-xl bg-teal-700 text-white text-[11px] font-bold flex items-center gap-1 hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-400"
            aria-label={`Perbesar grafik ${metric.title}`}
          >
            <Maximize2 className="w-3.5 h-3.5" /> Lebarkan
          </button>
        </div>
      </div>

      <KmsChart
        metric={metric}
        rows={rows}
        sex={sex}
        activeIndex={activeIndex}
        onPick={onPick}
        height={244}
        showHint
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-bold text-slate-600">
        {status ? (
          <span className={`px-2 py-0.5 rounded-full border ${status.code === 'N' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
            {status.label} (z {status.z})
          </span>
        ) : (
          <span className="text-slate-400">Status belum dapat dihitung</span>
        )}
        <span className="text-slate-400">Kurva Permenkes 2/2020</span>
      </div>
    </div>
  );
}

function ChartModal({ metric, rows, sex, status, activeIndex, onPick, onClose, onMetric, metricKey }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const current = rows[activeIndex];

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Grafik ${metric.title} layar penuh`}
        className="bg-[#FCFBF8] w-full sm:max-w-4xl max-h-[96vh] sm:max-h-[92vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-200/80 bg-white flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-teal-700">Grafik Pertumbuhan KMS</p>
            <h3 className="font-black text-slate-900 text-base sm:text-lg leading-tight truncate">{metric.title}</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">{current.tgl} · usia {current.usia} bulan · {sex === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-2xl border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-400 flex-shrink-0"
            aria-label="Tutup grafik"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-3 overflow-y-auto">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {METRICS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onMetric(item.key)}
                  className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 transition ${item.key === metricKey ? TONE[item.tone].active : 'bg-white text-slate-600 border border-slate-200'}`}
                >
                  <Icon className="w-3.5 h-3.5" /> {item.short}
                </button>
              );
            })}
          </div>

          <div className="mt-3 bg-white rounded-2xl border border-slate-200 p-2 sm:p-3">
            <KmsChart
              metric={metric}
              rows={rows}
              sex={sex}
              activeIndex={activeIndex}
              onPick={onPick}
              height="clamp(240px, 52vh, 440px)"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-1"><span className="w-3 h-1.5 rounded-full bg-[#0F766E]" /> Median</span>
            <span className="flex items-center gap-1"><span className="w-3 h-1.5 rounded-full bg-[#334155]" /> Garis SD</span>
            <span className="flex items-center gap-1"><span className="w-3 h-1.5 rounded-full bg-[#1D4ED8]" /> Anak ini</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#DCFCE7]" /> Normal</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#FEF3C7]" /> Waspada</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#FEE2E2]" /> Risiko</span>
            {status && <span className="ml-auto px-2 py-0.5 rounded-full border border-slate-200 bg-white">{status.label} · z {status.z}</span>}
          </div>

          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Cubit atau pakai roda tetikus untuk memperbesar, geser untuk mengikuti titik, dan ketuk titik untuk melihat nilai tiap penimbangan. Label SD mengikuti Permenkes No. 2 Tahun 2020.
          </p>
        </div>
      </div>
    </div>
  );
}

function KmsChart({ metric, rows, sex, activeIndex, onPick, height, showHint = false }) {
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const drag = useRef(null);
  const pinch = useRef(null);
  const pointers = useRef(new Map());
  const [hover, setHover] = useState(null);

  const { points, refs, domain, useLength } = useMemo(() => buildGeometry(metric, rows, sex), [metric, rows, sex]);
  const [view, setView] = useState(null);
  useEffect(() => { setView(null); }, [metric.key, sex, domain.x0, domain.x1, domain.y0, domain.y1]);

  const v = view || domain;
  const W = 480;
  const H = useLength ? 360 : 320;
  const padL = 44, padR = 60, padT = 16, padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const clampView = (next) => {
    const spanX = next.x1 - next.x0, spanY = next.y1 - next.y0;
    const shiftX = next.x0 < domain.x0 ? domain.x0 - next.x0 : next.x0 + spanX > domain.x1 ? domain.x1 - (next.x0 + spanX) : 0;
    const shiftY = next.y0 < domain.y0 ? domain.y0 - next.y0 : next.y0 + spanY > domain.y1 ? domain.y1 - (next.y0 + spanY) : 0;
    return { x0: next.x0 + shiftX, x1: next.x1 + shiftX, y0: next.y0 + shiftY, y1: next.y1 + shiftY };
  };

  const zoomAt = (factor, fx, fy) => {
    const spanX = (v.x1 - v.x0) * factor;
    const spanY = (v.y1 - v.y0) * factor;
    if (spanX > (domain.x1 - domain.x0) || spanY > (domain.y1 - domain.y0)) { setView(null); return; }
    if (spanX < (domain.x1 - domain.x0) / 30) return;
    const cx = v.x0 + (fx ?? 0.5) * (v.x1 - v.x0);
    const cy = v.y0 + (fy ?? 0.5) * (v.y1 - v.y0);
    setView(clampView({
      x0: cx - spanX * (fx ?? 0.5),
      x1: cx + spanX * (1 - (fx ?? 0.5)),
      y0: cy - spanY * (fy ?? 0.5),
      y1: cy + spanY * (1 - (fy ?? 0.5))
    }));
  };

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (event) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const fx = (event.clientX - rect.left) / rect.width;
      const fy = 1 - (event.clientY - rect.top) / rect.height;
      zoomAt(event.deltaY > 0 ? 1.18 : 1 / 1.18, fx, fy);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const getX = (value) => padL + ((value - v.x0) / (v.x1 - v.x0 || 1)) * plotW;
  const getY = (value) => padT + plotH - ((value - v.y0) / (v.y1 - v.y0 || 1)) * plotH;

  const lineFor = (index) => {
    const segs = [];
    for (const ref of refs) {
      const z = ref.z?.[index];
      if (!Number.isFinite(z)) continue;
      segs.push([getX(ref.x), getY(z)]);
    }
    return segs;
  };
  const toPath = (segs) => segs.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const bandPolygon = (lowerIdx, upperIdx) => {    const up = lineFor(upperIdx);
    const low = lineFor(lowerIdx);
    if (!up.length || !low.length) return '';
    return `${up.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} ${[...low].reverse().map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}`;
  };
  // Area di bawah -3SD (merah) dan di atas +3SD mengikuti tepi plot.
  const bandToBottom = (index) => {
    const segs = lineFor(index);
    if (!segs.length) return '';
    const top = segs.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return `${top} ${(segs.at(-1)[0]).toFixed(1)},${padT + plotH} ${(segs[0][0]).toFixed(1)},${padT + plotH}`;
  };

  const yStep = niceStep(v.y1 - v.y0, useLength ? 6 : 6);
  const yTicks = [];
  for (let tick = Math.ceil(v.y0 / yStep) * yStep; tick <= v.y1 + 1e-9; tick += yStep) yTicks.push(Number(tick.toFixed(2)));

  // KMS mencetak satu kolom per bulan; label dipangkas agar tidak bertumpuk.
  const monthGap = v.x1 - v.x0;
  const xStep = monthGap <= 12 ? 1 : monthGap <= 26 ? 3 : monthGap <= 48 ? 6 : 12;
  const xTicks = [];
  for (let tick = Math.ceil(v.x0); tick <= v.x1 + 1e-9; tick += 1) if ((tick - Math.ceil(v.x0)) % xStep === 0) xTicks.push(tick);

  const childPath = points.map((p) => `${getX(p.x).toFixed(1)},${getY(p.y).toFixed(1)}`).join(' ');
  const active = points.find((p) => p.idx === activeIndex) || points.at(-1);

  // Label angka tiap titik: semua titik diberi label, ditempatkan bergantian
  // atas/bawah dengan jarak bertingkat + garis penunjuk bila perlu, supaya
  // tidak ada nilai yang hilang maupun bertumpuk.
  const labels = useMemo(() => {
    const placed = [];
    const out = [];
    const hit = (a, b) => !(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0);
    const dots = points.map((p) => ({ x0: getX(p.x) - 4.5, x1: getX(p.x) + 4.5, y0: getY(p.y) - 4.5, y1: getY(p.y) + 4.5 }));
    const order = [...points].sort((a, b) => a.x - b.x);

    order.forEach((p, i) => {
      const text = p.y.toFixed(1);
      const w = Math.max(14, text.length * 5.6);
      const h = 10;
      const px = getX(p.x);
      const py = getY(p.y);
      const firstUp = i % 2 === 0;
      const candidates = [];
      for (const d of [0, 10, 20, 30, 40]) {
        for (const up of firstUp ? [true, false] : [false, true]) {
          candidates.push(up
            ? { x: px - w / 2, y: py - 9 - d, dir: -1, d }
            : { x: px - w / 2, y: py + 6 + d, dir: 1, d });
        }
      }
      candidates.push({ x: px + 6, y: py - 5, dir: 0, d: 0 }, { x: px - w - 6, y: py - 5, dir: 0, d: 0 });

      let chosen = null;
      let fallback = null;
      let fallbackHits = Infinity;
      for (const cand of candidates) {
        const pad = 2.5;
        const box = { x0: cand.x - pad, x1: cand.x + w + pad, y0: cand.y - pad, y1: cand.y + h + pad };
        if (box.x0 < padL || box.x1 > W - padR || box.y0 < padT || box.y1 > padT + plotH) continue;
        const hits = placed.filter((other) => hit(box, other)).length + dots.filter((dot) => hit(box, dot)).length;
        if (hits === 0) { chosen = { cand, box }; break; }
        if (hits < fallbackHits) { fallbackHits = hits; fallback = { cand, box }; }
      }
      const pick = chosen || fallback;
      if (!pick) return;
      placed.push(pick.box);
      out.push({
        idx: p.idx,
        x: pick.cand.x,
        y: pick.cand.y,
        text,
        active: p.idx === activeIndex,
        leader: pick.cand.dir !== 0 && pick.cand.d >= 9
          ? { x1: px, y1: py + (pick.cand.dir < 0 ? -4 : 4), x2: pick.cand.x + w / 2, y2: pick.cand.dir < 0 ? pick.cand.y + h + 1 : pick.cand.y - 1 }
          : null
      });
    });
    return out;
  }, [points, activeIndex, v.x0, v.x1, v.y0, v.y1, padL, padR, padT, plotH, W]);


  // preserveAspectRatio "meet" menyisakan letterbox; hitung skala & offset nyata
  // supaya posisi jari sama dengan koordinat viewBox.
  const scaleInfo = () => {
    const rect = svgRef.current.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H) || 1;
    return { rect, scale, offX: (rect.width - W * scale) / 2, offY: (rect.height - H * scale) / 2 };
  };

  const pointerPos = (event) => {
    const { rect, scale, offX, offY } = scaleInfo();
    return {
      x: (event.clientX - rect.left - offX) / scale,
      y: (event.clientY - rect.top - offY) / scale
    };
  };

  const nearestPoint = (px, py) => {
    let best = null;
    let bestDist = Infinity;
    for (const p of points) {
      const dx = getX(p.x) - px;
      const dy = getY(p.y) - py;
      const d = dx * dx + dy * dy;
      if (d < bestDist) { bestDist = d; best = p; }
    }
    return bestDist <= 26 * 26 ? best : null;
  };

  const onPointerDown = (event) => {
    pointers.current.set(event.pointerId, pointerPos(event));
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* pointer sintetis/perangkat tanpa capture */ }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), view: v };
    } else {
      drag.current = { x: event.clientX, y: event.clientY, view: v, moved: false };
    }
  };

  const onPointerMove = (event) => {
    if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, pointerPos(event));
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.dist > 0) {
        const ratio = pinch.current.dist / Math.max(dist, 1);
        const base = pinch.current.view;
        const spanX = (base.x1 - base.x0) * ratio;
        const spanY = (base.y1 - base.y0) * ratio;
        if (spanX <= (domain.x1 - domain.x0) && spanX >= (domain.x1 - domain.x0) / 30) {
          const cx = (base.x0 + base.x1) / 2;
          const cy = (base.y0 + base.y1) / 2;
          setView(clampView({ x0: cx - spanX / 2, x1: cx + spanX / 2, y0: cy - spanY / 2, y1: cy + spanY / 2 }));
        }
      }
      return;
    }
    const start = drag.current;
    if (start) {
      const { scale } = scaleInfo();
      const dx = ((event.clientX - start.x) / scale) * ((start.view.x1 - start.view.x0) / plotW);
      const dy = ((event.clientY - start.y) / scale) * ((start.view.y1 - start.view.y0) / plotH);
      if (Math.abs(event.clientX - start.x) + Math.abs(event.clientY - start.y) > 4) start.moved = true;
      const next = clampView({ x0: start.view.x0 - dx, x1: start.view.x1 - dx, y0: start.view.y0 + dy, y1: start.view.y1 + dy });
      setView(next.x1 - next.x0 >= (domain.x1 - domain.x0) - 1e-6 && next.y1 - next.y0 >= (domain.y1 - domain.y0) - 1e-6 ? null : next);
      return;
    }
    const pos = pointerPos(event);
    const p = nearestPoint(pos.x, pos.y);
    setHover(p);
  };

  const onPointerUp = (event) => {
    const start = drag.current;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (start && !start.moved) {
      const pos = pointerPos(event);
      const p = nearestPoint(pos.x, pos.y);
      if (p) onPick?.(p.idx);
    }
    drag.current = null;
  };

  const hoverPoint = hover && points.find((p) => p.idx === hover.idx);
  const tipW = 150, tipH = 64;
  const tipX = hoverPoint ? Math.min(Math.max(getX(hoverPoint.x) - tipW / 2, padL), W - padR - tipW) : 0;
  const tipY = hoverPoint ? Math.max(getY(hoverPoint.y) - tipH - 12, padT + 2) : 0;
  const zoomLevel = Math.round(((domain.x1 - domain.x0) / (v.x1 - v.x0)) * 100);

  return (
    <div ref={wrapRef} className="relative w-full" style={height ? { height } : undefined}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className={(height ? "w-full h-full" : "w-full h-auto") + " select-none touch-none cursor-grab active:cursor-grabbing"}
        role="img"
        aria-label={`Grafik ${metric.title} dengan kurva KMS`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => { drag.current = null; setHover(null); }}
        onDoubleClick={() => setView(null)}
      >
        <defs>
          <clipPath id={`clip-${metric.key}`}><rect x={padL} y={padT} width={plotW} height={plotH} /></clipPath>
          <linearGradient id="bandGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#BBF7D0" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        <rect x={padL} y={padT} width={plotW} height={plotH} fill="#FFFFFF" />

        <g clipPath={`url(#clip-${metric.key})`}>
          <polygon fill="#FEE2E2" points={bandToBottom(0)} />
          <polygon fill="#FDE68A" points={bandPolygon(0, 1)} />
          <polygon fill="url(#bandGreen)" points={bandPolygon(1, 5)} />
          {yTicks.map((tick) => (
            <line key={`grid-${tick}`} x1={padL} y1={getY(tick)} x2={W - padR} y2={getY(tick)} stroke="#E5E7EB" strokeWidth="0.7" />
          ))}
          {xTicks.map((tick) => (
            <line key={`gx-${tick}`} x1={getX(tick)} y1={padT} x2={getX(tick)} y2={padT + plotH} stroke="#EEF2F1" strokeWidth="0.6" />
          ))}

          {[0, 1, 2, 5, 6].map((index) => (
            <path key={index} d={toPath(lineFor(index))} fill="none" stroke={SD_COLORS[index]} strokeWidth="1" opacity="0.75" />
          ))}
          <path d={toPath(lineFor(3))} fill="none" stroke="#0B5F5A" strokeWidth="3" />
          <path d={toPath(lineFor(4))} fill="none" stroke={SD_COLORS[4]} strokeWidth="1" opacity="0.75" />

          {points.length > 1 && (
            <path d={toPath(points.map((p) => [getX(p.x), getY(p.y)]))} fill="none" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          )}
          {active && (
            <circle cx={getX(active.x)} cy={getY(active.y)} r="7.5" fill="#1D4ED8" opacity="0.16" />
          )}
          {labels.filter((label) => label.leader).map((label) => (
            <line
              key={`lead-${label.idx}`}
              x1={label.leader.x1}
              y1={label.leader.y1}
              x2={label.leader.x2}
              y2={label.leader.y2}
              stroke="#93C5FD"
              strokeWidth="0.8"
            />
          ))}
          {labels.map((label) => (
            <text
              key={`lbl-${label.idx}`}
              x={label.x}
              y={label.y + 9}
              fontSize={label.active ? 11 : 9.5}
              fontWeight={label.active ? 800 : 700}
              fill="#1E40AF"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {label.text}
            </text>
          ))}
          {points.map((p) => (
            <circle
              key={`p-${p.idx}`}
              cx={getX(p.x)}
              cy={getY(p.y)}
              r={p.idx === activeIndex ? 4.4 : 3.2}
              fill="#1D4ED8"
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
          ))}
        </g>

        {/* Label SD di tepi kanan seperti lembar KMS cetak */}
        {[0, 1, 2, 3, 4, 5, 6].map((index) => {
          const segs = lineFor(index);
          const last = segs.at(-1);
          if (!last) return null;
          const y = Math.min(Math.max(last[1], padT + 5), padT + plotH - 2);
          return (
            <text key={`sd-${index}`} x={W - padR + 7} y={y + 2.8} fontSize="8.5" fontWeight="700" fill={SD_COLORS[index]}>
              {SD_LABELS[index].replace('Median', 'Med')}
            </text>
          );
        })}

        {yTicks.map((tick) => (
          <text key={`y-${tick}`} x={padL - 6} y={getY(tick) + 3} fontSize="11.5" fontWeight="600" fill="#64748B" textAnchor="end">
            {tick.toFixed(yStep < 1 ? 1 : 0)}
          </text>
        ))}
        {xTicks.map((tick) => (
          <text key={`x-${tick}`} x={getX(tick)} y={padT + plotH + 13} fontSize="11.5" fontWeight="600" fill="#475569" textAnchor="middle">{tick}</text>
        ))}

        <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#94A3B8" strokeWidth="1" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#94A3B8" strokeWidth="1" />
        <text x={padL - 6} y={padT - 6} fontSize="11.5" fontWeight="800" fill="#334155" textAnchor="end">{metric.unit}</text>
        <text x={W - padR} y={padT + plotH + 28} fontSize="11" fontWeight="700" fill="#64748B" textAnchor="end">{metric.axis}</text>

        {hoverPoint && (
          <g pointerEvents="none">
            <line x1={getX(hoverPoint.x)} y1={padT} x2={getX(hoverPoint.x)} y2={padT + plotH} stroke="#1D4ED8" strokeWidth="0.7" strokeDasharray="3 3" opacity="0.6" />
            <rect x={tipX} y={tipY} width={tipW} height={tipH} rx="7" fill="#0F172A" opacity="0.94" />
            <text x={tipX + 11} y={tipY + 17} fontSize="12" fontWeight="700" fill="#E2E8F0">{hoverPoint.row.tgl}</text>
            <text x={tipX + 11} y={tipY + 34} fontSize="15" fontWeight="800" fill="#FFFFFF">{hoverPoint.y.toFixed(1)} {metric.unit}</text>
            <text x={tipX + 11} y={tipY + 51} fontSize="11" fill="#CBD5E1">Usia {hoverPoint.row.usia} bln · ketuk untuk pilih</text>
          </g>
        )}
      </svg>

      <div className="absolute top-1 right-1 flex items-center gap-1">
        <div className="flex items-center rounded-lg border border-slate-200 bg-white/95 overflow-hidden shadow-xs">
          <button type="button" onClick={() => zoomAt(1.35)} disabled={!view} className="w-7 h-7 flex items-center justify-center text-slate-700 font-black disabled:opacity-40" aria-label="Perkecil grafik">−</button>
          <span className="px-1 text-[9px] font-bold text-slate-500 tabular-nums select-none">{zoomLevel}%</span>
          <button type="button" onClick={() => zoomAt(1 / 1.35)} disabled={(v.x1 - v.x0) <= (domain.x1 - domain.x0) / 28} className="w-7 h-7 flex items-center justify-center text-slate-700 font-black" aria-label="Perbesar grafik">+</button>
        </div>
        {view && (
          <button type="button" onClick={() => setView(null)} className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600" aria-label="Reset zoom">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {showHint && !view && (
        <span className="absolute bottom-1 right-2 text-[9px] font-semibold text-slate-400 flex items-center gap-1 pointer-events-none">
          <MousePointerClick className="w-3 h-3" /> ketuk titik · cubit untuk zoom
        </span>
      )}
    </div>
  );
}
