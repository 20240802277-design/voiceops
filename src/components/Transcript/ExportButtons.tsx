// components/Transcript/ExportButtons.tsx — PDF and CSV export

import { Download, FileText, Table } from 'lucide-react';
import type { TranscriptionResult } from '../../lib/types';
import { formatDuration, formatDate, formatWER } from '../../lib/utils';

interface ExportButtonsProps {
  result: TranscriptionResult;
}

function exportCSV(result: TranscriptionResult) {
  const rows: string[][] = [
    ['segment_id', 'start', 'end', 'speaker', 'confidence', 'text'],
    ...result.segments.map((s) => [
      String(s.id),
      s.start.toFixed(2),
      s.end.toFixed(2),
      s.speaker ?? '',
      s.confidence != null ? s.confidence.toFixed(3) : '',
      `"${s.text.replace(/"/g, '""')}"`,
    ]),
  ];

  const csv = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transcript_${result.job_id}_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function exportPDF(result: TranscriptionResult) {
  // Dynamically import jsPDF to avoid bundle bloat if not needed
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFontSize(20);
  doc.setTextColor(99, 102, 241);
  doc.text('VoiceOps Sentinel', 14, 20);

  doc.setFontSize(11);
  doc.setTextColor(60, 60, 60);
  doc.text('Transcription Report', 14, 28);

  // Metadata
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const meta = [
    `Job ID: ${result.job_id}`,
    `File: ${result.audio_file}`,
    `Duration: ${formatDuration(result.duration_seconds)}`,
    `Language: ${result.language}`,
    `ASR Backend: ${result.asr_backend}`,
    `Processed: ${formatDate(result.processed_at)}`,
    result.wer_score != null ? `WER Score: ${formatWER(result.wer_score)}` : '',
  ].filter(Boolean).join('   |   ');
  doc.text(meta, 14, 36, { maxWidth: pageWidth - 28 });

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 42, pageWidth - 14, 42);

  let y = 50;

  // Intelligence Summary
  if (result.summary_issue || result.summary_resolution) {
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text('Call Intelligence Summary', 14, y);
    y += 7;

    if (result.summary_issue) {
      doc.setFontSize(9);
      doc.setTextColor(180, 120, 0);
      doc.text('Issue:', 14, y);
      doc.setTextColor(80, 80, 80);
      const issueLines = doc.splitTextToSize(result.summary_issue, pageWidth - 40);
      doc.text(issueLines, 32, y);
      y += issueLines.length * 5 + 3;
    }
    if (result.summary_resolution) {
      doc.setFontSize(9);
      doc.setTextColor(21, 128, 61);
      doc.text('Resolution:', 14, y);
      doc.setTextColor(80, 80, 80);
      const resLines = doc.splitTextToSize(result.summary_resolution, pageWidth - 50);
      doc.text(resLines, 42, y);
      y += resLines.length * 5 + 3;
    }
    if (result.summary_follow_up && result.summary_follow_up !== 'None') {
      doc.setFontSize(9);
      doc.setTextColor(37, 99, 235);
      doc.text('Follow-up:', 14, y);
      doc.setTextColor(80, 80, 80);
      const fuLines = doc.splitTextToSize(result.summary_follow_up, pageWidth - 46);
      doc.text(fuLines, 40, y);
      y += fuLines.length * 5 + 5;
    }

    doc.line(14, y, pageWidth - 14, y);
    y += 8;
  }

  // Full Transcript
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);
  doc.text('Full Transcript', 14, y);
  y += 7;

  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  const transcriptLines = doc.splitTextToSize(result.full_transcript, pageWidth - 28);
  doc.text(transcriptLines, 14, y);
  y += transcriptLines.length * 4.5 + 10;

  // Segment table (new page if needed)
  if (y > 240) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);
  doc.text('Transcript Segments', 14, y);

  autoTable(doc, {
    startY: y + 5,
    head: [['#', 'Start', 'End', 'Speaker', 'Conf.', 'Text']],
    body: result.segments.map((s) => [
      s.id,
      formatDuration(s.start),
      formatDuration(s.end),
      s.speaker ?? '—',
      s.confidence != null ? `${Math.round(s.confidence * 100)}%` : '—',
      s.text.trim(),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 5: { cellWidth: 'auto' } },
  });

  doc.save(`voiceops_transcript_${result.job_id}.pdf`);
}

export function ExportButtons({ result }: ExportButtonsProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5 text-xs text-surface-400 dark:text-surface-500 mr-1">
        <Download className="w-3.5 h-3.5" />
        Export:
      </div>
      <button
        id="export-pdf"
        onClick={() => exportPDF(result)}
        className="btn-secondary text-xs py-1.5 px-3"
        aria-label="Export transcript as PDF"
      >
        <FileText className="w-3.5 h-3.5" />
        PDF
      </button>
      <button
        id="export-csv"
        onClick={() => exportCSV(result)}
        className="btn-secondary text-xs py-1.5 px-3"
        aria-label="Export transcript segments as CSV"
      >
        <Table className="w-3.5 h-3.5" />
        CSV
      </button>
    </div>
  );
}
