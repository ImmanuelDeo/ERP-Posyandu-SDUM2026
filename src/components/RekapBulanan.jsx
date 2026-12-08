// src/components/RekapBulanan.jsx
import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import { examinationRows, createWorkbook, examinationFilename } from '../utils/spreadsheet';
import { statusAntropometri, STATUS_KEYS } from '../utils/nutritionStatus';
import { LAYANAN_FIELDS } from '../utils/layanan';

const bulanIni = () => new Date().toISOString().slice(0, 7);

const statusTone = (code) => code === 'N' ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
  : ['SK', 'K', 'SP', 'P', 'GB', 'GK', 'MI', 'MA'].includes(code)
    ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-amber-50 text-amber-800 border-amber-200';

/**
 * Rekap satu bulan untuk semua balita: kolomnya mengikuti formulir
 * Pemeriksaan Rutin Bulanan + Pelayanan Kesehatan Posyandu.
 */
export default function RekapBulanan({ children = [], tenantId }) {
  const [bulan, setBulan] = useState(bulanIni);

  const rows = useMemo(() => {
    try {
      return examinationRows(children, bulan);
    } catch {
      return [];
    }
  }, [children, bulan]);

  const handleExport = () => {
    if (rows.length) XLSX.writeFile(createWorkbook(rows), examinationFilename(tenantId, bulan));
  };

  return (
    <details className="bg-white rounded-2xl border border-slate-200 shadow-xs">
      <summary className="min-h-[46px] px-3.5 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-bold text-slate-800 uppercase tracking-wider">
        <span>Rekap Bulanan (Formulir Posyandu)</span>
        <span className="normal-case tracking-normal text-[10px] text-slate-400 font-semibold">{rows.length} pemeriksaan</span>
      </summary>

      <div className="px-3.5 pb-3.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <label htmlFor="rekap-bulan" className="font-bold text-slate-600">Bulan</label>
          <input
            id="rekap-bulan"
            type="month"
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
            className="h-9 px-2 border border-slate-200 rounded-lg bg-white font-semibold text-slate-800"
          />
          <button
            type="button"
            onClick={handleExport}
            disabled={!rows.length}
            className="h-9 px-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg font-bold flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Bulan Ini</span>
          </button>
        </div>

        {rows.length === 0 ? (
          <p className="text-[11px] text-slate-500">Belum ada pemeriksaan pada bulan ini.</p>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-2">Tanggal</th>
                  <th className="py-2 px-2">Nama</th>
                  <th className="py-2 px-2">Usia</th>
                  <th className="py-2 px-2">BB</th>
                  <th className="py-2 px-2">TB</th>
                  <th className="py-2 px-2">LK</th>
                  <th className="py-2 px-2">LiLA</th>
                  {STATUS_KEYS.map(([key, label]) => <th key={key} className="py-2 px-2">{label}</th>)}
                  <th className="py-2 px-2">Layanan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
                {rows.map(({ child, measurement }) => {
                  const status = statusAntropometri(measurement, child.gender);
                  const layanan = LAYANAN_FIELDS
                    .filter(field => measurement?.layanan?.[field.key])
                    .map(field => `${field.label}: ${measurement.layanan[field.key]}`);
                  return (
                    <tr key={`${child.id}-${measurement?.tgl}`} className="hover:bg-slate-50">
                      <td className="py-2 px-2 whitespace-nowrap">{measurement?.tgl || '-'}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{child.nama}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{measurement?.usia ?? '-'} bln</td>
                      <td className="py-2 px-2">{measurement?.bb ?? '-'}</td>
                      <td className="py-2 px-2">{measurement?.tb ?? '-'}</td>
                      <td className="py-2 px-2">{measurement?.lk ?? '-'}</td>
                      <td className="py-2 px-2">{measurement?.lila ?? '-'}</td>
                      {STATUS_KEYS.map(([key]) => (
                        <td key={key} className="py-2 px-2 whitespace-nowrap">
                          {status?.[key]
                            ? <span className={`px-1.5 py-0.5 rounded border text-[10px] ${statusTone(status[key].code)}`}>{status[key].label}</span>
                            : '-'}
                        </td>
                      ))}
                      <td className="py-2 px-2 min-w-[160px] text-[10px] font-medium text-slate-600">
                        {layanan.length ? layanan.join(' • ') : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-[10px] text-slate-400">
          Status memakai ambang Permenkes No. 2 Tahun 2020. File Excel memuat kolom identitas Kartu Bantu, hasil ukur, status, dan layanan.
        </p>
      </div>
    </details>
  );
}
