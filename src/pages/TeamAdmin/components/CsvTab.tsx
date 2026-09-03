// src/pages/TeamAdmin/components/CsvTab.tsx
import React, { useRef, useState, useCallback } from 'react';
import type { CsvImportResult } from '../../../hooks/useTeamSetup';

const CSV_TEMPLATE_HEADERS = ['Name', 'Email', 'Department', 'Job Title'];
const CSV_TEMPLATE_ROWS = [
  ['Jane Smith', 'jane.smith@company.com', 'Engineering', 'Senior Engineer'],
  ['Alex Johnson', 'alex.j@company.com', 'Product', 'Product Manager'],
  ['Maya Chen', 'maya.chen@company.com', 'Design', 'UX Designer'],
];

interface ParsedRow {
  name: string;
  email: string;
  department?: string;
  job_title?: string;
  isValid: boolean;
  reason?: string;
}

interface CsvTabProps {
  teamId: string;
  maxMembers: number;
  currentCount: number;
  onImport: (csvBase64: string, fieldMapping?: Record<string, string>) => Promise<void>;
  isImporting: boolean;
  lastResult: CsvImportResult | null;
}

function downloadCsvTemplate() {
  const rows = [CSV_TEMPLATE_HEADERS, ...CSV_TEMPLATE_ROWS];
  const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'micromove_team_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function parseCsvPreview(text: string): { headers: string[]; rows: ParsedRow[]; rawHeaders: string[] } {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return { headers: [], rows: [], rawHeaders: [] };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else { inQuotes = !inQuotes; }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim()); current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const rawHeaders = parseCSVLine(lines[0]);
  const normHeaders = rawHeaders.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, '_'));

  const findIdx = (candidates: string[]) => {
    for (const c of candidates) {
      const i = normHeaders.indexOf(c);
      if (i >= 0) return i;
    }
    return -1;
  };

  const nameIdx = findIdx(['name', 'full_name', 'employee_name', 'first_name']);
  const emailIdx = findIdx(['email', 'email_address', 'work_email']);
  const deptIdx = findIdx(['department', 'dept', 'team', 'division']);
  const titleIdx = findIdx(['job_title', 'title', 'position', 'role']);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const rows: ParsedRow[] = [];
  const seenEmails = new Set<string>();

  for (let i = 1; i < Math.min(lines.length, 201); i++) {
    const cells = parseCSVLine(lines[i]);
    const name = nameIdx >= 0 ? (cells[nameIdx] || '').trim() : '';
    const email = emailIdx >= 0 ? (cells[emailIdx] || '').trim().toLowerCase() : '';
    const department = deptIdx >= 0 ? (cells[deptIdx] || '').trim() : undefined;
    const job_title = titleIdx >= 0 ? (cells[titleIdx] || '').trim() : undefined;

    let isValid = true;
    let reason: string | undefined;

    if (!email || !emailRegex.test(email)) {
      isValid = false; reason = 'Invalid email';
    } else if (!name) {
      isValid = false; reason = 'Missing name';
    } else if (seenEmails.has(email)) {
      isValid = false; reason = 'Duplicate in CSV';
    }

    if (email) seenEmails.add(email);
    rows.push({ name, email, department, job_title, isValid, reason });
  }

  return { headers: rawHeaders, rows, rawHeaders };
}

export default function CsvTab({ teamId, maxMembers, currentCount, onImport, isImporting, lastResult }: CsvTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [csvBase64, setCsvBase64] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv')) {
      alert('Please select a .csv file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('File exceeds 5MB limit');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const b64 = btoa(unescape(encodeURIComponent(text)));
      setCsvBase64(b64);
      const { rows } = parseCsvPreview(text);
      setParsedRows(rows);
      setShowPreview(true);
    };
    reader.readAsText(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const validCount = parsedRows.filter(r => r.isValid).length;
  const invalidCount = parsedRows.filter(r => !r.isValid).length;
  const available = maxMembers - currentCount;

  const handleImport = async () => {
    if (!csvBase64) return;
    await onImport(csvBase64);
    setShowPreview(false);
    setFileName(null);
    setParsedRows([]);
    setCsvBase64(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div>
      <div className="ts-template-bar">
        <div className="ts-template-info">
          <span>📋</span>
          <span>
            <strong>Download our CSV template</strong> — pre-formatted with all required columns
          </span>
        </div>
        <button className="ts-btn ts-btn-outline ts-btn-sm" onClick={downloadCsvTemplate}>
          📥 Download Template
        </button>
      </div>

      {!showPreview && (
        <div
          className={`ts-upload-zone${dragOver ? ' drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          data-testid="csv-upload-zone"
        >
          <span className="ts-upload-icon">📁</span>
          <div className="ts-upload-title">Drop your CSV file here</div>
          <div className="ts-upload-sub">or click to browse from your computer</div>
          <button className="ts-btn ts-btn-primary ts-btn-sm" type="button" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
            Select File
          </button>
          <div className="ts-upload-reqs">
            <span>📄 Max 5MB</span>
            <span>👥 Up to 500 rows</span>
            <span>✓ Required: Name, Email</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            style={{ display: 'none' }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            data-testid="csv-file-input"
          />
        </div>
      )}

      {showPreview && parsedRows.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div className="ts-csv-preview-header">
            <div className="ts-csv-preview-title">📋 Preview</div>
            <div className="ts-csv-preview-meta">
              {fileName} · {parsedRows.length} rows
              {validCount < parsedRows.length && (
                <span style={{ color: 'var(--accent3)', marginLeft: 8 }}>
                  · {invalidCount} invalid
                </span>
              )}
            </div>
          </div>

          {/* Import summary stats */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
              <strong style={{ color: 'var(--accent)' }}>{Math.min(validCount, available)}</strong> will be imported
            </span>
            {invalidCount > 0 && (
              <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                · <strong style={{ color: 'var(--accent3)' }}>{invalidCount}</strong> invalid (will skip)
              </span>
            )}
            {validCount > available && (
              <span style={{ fontSize: '0.72rem', color: 'var(--accent4)' }}>
                · ⚠ Only {available} seats available
              </span>
            )}
          </div>

          <div className="ts-csv-table-wrap">
            <table className="ts-csv-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Job Title</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {parsedRows.slice(0, 15).map((row, i) => (
                  <tr key={i} className={!row.isValid ? 'row-error' : ''}>
                    <td>{row.name || <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.72rem' }}>
                      {row.email || <span style={{ color: 'var(--muted)' }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--muted)' }}>{row.department || '—'}</td>
                    <td style={{ color: 'var(--muted)' }}>{row.job_title || '—'}</td>
                    <td>
                      {row.isValid ? (
                        <span className="ts-csv-status valid">✓ Valid</span>
                      ) : (
                        <span className="ts-csv-status invalid" title={row.reason}>⚠ {row.reason}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {parsedRows.length > 15 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: '10px' }}>
                      … and {parsedRows.length - 15} more rows
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button
              className="ts-btn ts-btn-primary"
              onClick={handleImport}
              disabled={isImporting || validCount === 0}
              data-testid="csv-import-btn"
            >
              {isImporting ? '⏳ Importing…' : `✓ Import ${Math.min(validCount, available)} Members`}
            </button>
            <button
              className="ts-btn"
              onClick={() => { setShowPreview(false); setFileName(null); setParsedRows([]); setCsvBase64(null); }}
            >
              ✕ Cancel
            </button>
          </div>
        </div>
      )}

      {/* Import result summary */}
      {lastResult && !showPreview && (
        <div style={{ marginTop: 18 }}>
          <div className="ts-csv-preview-title" style={{ marginBottom: 12 }}>📊 Last Import Result</div>
          <div className="ts-import-summary">
            <div className="ts-import-stat">
              <div className="ts-import-stat-val" style={{ color: 'var(--accent)' }}>
                {lastResult.summary.imported}
              </div>
              <div className="ts-import-stat-label">Imported</div>
            </div>
            <div className="ts-import-stat">
              <div className="ts-import-stat-val" style={{ color: 'var(--accent4)' }}>
                {lastResult.summary.duplicates}
              </div>
              <div className="ts-import-stat-label">Duplicates</div>
            </div>
            <div className="ts-import-stat">
              <div className="ts-import-stat-val" style={{ color: 'var(--accent3)' }}>
                {lastResult.summary.invalid}
              </div>
              <div className="ts-import-stat-label">Invalid</div>
            </div>
            <div className="ts-import-stat">
              <div className="ts-import-stat-val">{lastResult.summary.total}</div>
              <div className="ts-import-stat-label">Total Rows</div>
            </div>
          </div>
          <button
            className="ts-btn ts-btn-outline ts-btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            📁 Import Another File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            style={{ display: 'none' }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
        </div>
      )}
    </div>
  );
}
