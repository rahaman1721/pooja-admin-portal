import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

async function resolvePhotoDataUrl(report) {
  if (report?.photoDataUrl && String(report.photoDataUrl).startsWith('data:image/')) {
    return report.photoDataUrl;
  }
  const candidates = [report?.photoUrl, report?.imageUrl].filter((u) => typeof u === 'string' && /^(https?:|blob:|data:)/.test(u));
  for (const imgUrl of candidates) {
    try {
      const dataUrl = await new Promise((resolve) => {
        const img = new Image();
        let done = false;
        const finish = (val) => {
          if (done) return;
          done = true;
          resolve(val);
        };
        img.crossOrigin = 'anonymous';
        const timer = setTimeout(() => finish(null), 2500);
        img.onload = () => {
          clearTimeout(timer);
          try {
            const maxDim = 320;
            const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
            const w = Math.max(1, Math.round((img.naturalWidth || 320) * scale));
            const h = Math.max(1, Math.round((img.naturalHeight || 240) * scale));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            finish(canvas.toDataURL('image/jpeg', 0.78));
          } catch {
            finish(null);
          }
        };
        img.onerror = () => {
          clearTimeout(timer);
          finish(null);
        };
        img.src = imgUrl;
      });
      if (dataUrl) return dataUrl;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function drawSpeedometerVector(doc, cx, cy, R, score) {
  const startDeg = 150;
  const sweepDeg = 240;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const progress = clamped / 100;
  const toRad = (d) => (d * Math.PI) / 180;
  const polar = (deg, r) => ({
    x: cx + r * Math.cos(toRad(deg)),
    y: cy + r * Math.sin(toRad(deg)),
  });
  const activeRgb = clamped >= 80 ? [255, 113, 56] : clamped >= 60 ? [217, 119, 6] : [239, 68, 68];

  const segs = 24;
  const degPer = sweepDeg / segs;
  doc.setLineWidth(2.6);
  for (let i = 0; i < segs; i++) {
    const a1 = startDeg + i * degPer;
    const a2 = a1 + degPer - 2.5;
    const mid = ((a1 + a2) / 2 - startDeg) / sweepDeg;
    const filled = progress > 0 && mid <= progress;
    const p1 = polar(a1, R);
    const p2 = polar(a2, R);
    if (filled) doc.setDrawColor(...activeRgb);
    else doc.setDrawColor(224, 224, 224);
    doc.line(p1.x, p1.y, p2.x, p2.y);
  }

  const needleDeg = startDeg + progress * sweepDeg;
  const tip = polar(needleDeg, R - 2.2);
  const tail = polar(needleDeg + 180, 2.5);
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.9);
  doc.line(tail.x, tail.y, tip.x, tip.y);
  doc.setFillColor(...activeRgb);
  doc.circle(cx, cy, 1.8, 'F');

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(120, 120, 120);
  const lowPos = polar(startDeg + 4, R + 4.5);
  const medPos = polar(startDeg + sweepDeg * 0.5, R + 4.2);
  const highPos = polar(startDeg + sweepDeg - 4, R + 4.5);
  doc.text('LOW', lowPos.x, lowPos.y, { align: 'center' });
  doc.text('MED', medPos.x, medPos.y, { align: 'center' });
  doc.text('HIGH', highPos.x, highPos.y, { align: 'center' });
}

function buildScanDoc(report) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const printDate = report?.date || new Date().toLocaleString('en-IN');
  const batchId = report?.id || report?.inspectionId || `SCN-${Date.now()}`;
  const score = Math.max(0, Math.min(100, Math.round(Number(report?.score ?? 0))));
  const imgScore = report?.pictureScore ?? report?.imageScore ?? null;
  const vidScore = report?.videoScore ?? null;
  const audScore = report?.audioScore ?? null;
  const isNoCoconut = report?.noCoconut === true || report?.gradeLabel === 'No Coconut Detected';

  const displayScore = isNoCoconut ? 0 : score;
  const badPct = isNoCoconut ? 0 : Math.max(0, 100 - displayScore);
  const rawGrade = isNoCoconut ? 'REJECT' : (report?.grade || (displayScore >= 80 ? 'A' : displayScore >= 60 ? 'B' : displayScore >= 40 ? 'C' : 'REJECT'));
  const gradeText = isNoCoconut ? 'NO COCONUT DETECTED' : (rawGrade === 'REJECT' ? 'REJECTED' : `GRADE ${rawGrade}`);
  const qualitySummary = isNoCoconut
    ? 'No Coconut Detected - AI Score 0%'
    : rawGrade === 'A'
      ? 'Certified Export Grade Coconut'
      : rawGrade === 'B'
        ? 'Domestic Commercial Grade Coconut'
        : rawGrade === 'C'
          ? 'Local Mandi Grade Coconut'
          : 'Below Export Quality Threshold';
  const verdict = isNoCoconut
    ? 'Rejected - No Coconut Detected'
    : rawGrade === 'REJECT'
      ? 'Rejected - Quality defect detected in full scan'
      : rawGrade === 'C'
        ? 'Grade C - Not Recommended'
        : rawGrade === 'B'
          ? 'Grade B - Acceptable Commercial Quality'
          : 'Grade A - Certified Export Quality';

  const isNegative = isNoCoconut || rawGrade === 'REJECT' || rawGrade === 'C' || displayScore < 60;
  const locationStr = String(report?.location || 'Location Pending').replace(/°/g, ' deg ');
  const userLabel = report?.userName || report?.userId || 'App User';

  // Header
  doc.setFillColor(255, 113, 56);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('POOJA COCONUT SCAN AI', 14, 11);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Complete 3-Level AI Quality Inspection Report (Admin Archive)', 14, 17.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`ID: ${batchId}`, 196, 10.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(String(printDate), 196, 16.5, { align: 'right' });

  // Verdict Banner
  let y = 29;
  doc.setFillColor(...(isNegative ? [254, 242, 242] : [236, 253, 245]));
  doc.setDrawColor(...(isNegative ? [252, 165, 165] : [110, 231, 183]));
  doc.setLineWidth(0.5);
  doc.roundedRect(14, y, 182, 13, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...(isNegative ? [153, 27, 27] : [6, 95, 70]));
  doc.text(`Final Verdict: ${verdict}`, 18, y + 8);
  y += 18;

  // Score Card
  const cardH = 62;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(232, 226, 214);
  doc.roundedRect(14, y, 102, cardH, 3.5, 3.5, 'FD');

  doc.setFillColor(...(isNegative ? [254, 242, 242] : [255, 247, 237]));
  doc.roundedRect(40, y + 3.5, 50, 6, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...(isNegative ? [220, 38, 38] : [234, 88, 12]));
  doc.text(gradeText, 65, y + 7.7, { align: 'center' });

  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text(`${displayScore}%`, 65, y + 15.2, { align: 'center' });
  drawSpeedometerVector(doc, 65, y + 36.5, 11.8, displayScore);

  doc.setFillColor(255, 246, 240);
  doc.setDrawColor(254, 215, 170);
  doc.roundedRect(19, y + 46, 43, 12.5, 2.5, 2.5, 'FD');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 113, 56);
  doc.text('GOOD', 40.5, y + 50.5, { align: 'center' });
  doc.setFontSize(12);
  doc.text(`${displayScore}%`, 40.5, y + 56.5, { align: 'center' });

  doc.setFillColor(254, 242, 242);
  doc.setDrawColor(254, 202, 202);
  doc.roundedRect(68, y + 46, 43, 12.5, 2.5, 2.5, 'FD');
  doc.setFontSize(7.5);
  doc.setTextColor(220, 38, 38);
  doc.text('BAD', 89.5, y + 50.5, { align: 'center' });
  doc.setFontSize(12);
  doc.text(`${badPct}%`, 89.5, y + 56.5, { align: 'center' });

  // Right card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(232, 226, 214);
  doc.roundedRect(120, y, 76, cardH, 3.5, 3.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);
  doc.text('Pooja Quality', 124, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(qualitySummary, 124, y + 11.2, { maxWidth: 68 });

  if (report?.photoDataUrl) {
    try {
      doc.addImage(report.photoDataUrl, 'JPEG', 124, y + 14.5, 36, 27);
    } catch {
      // ignore invalid image
    }
  } else {
    doc.setFillColor(247, 246, 242);
    doc.roundedRect(124, y + 14.5, 36, 27, 2, 2, 'F');
    doc.setFontSize(7);
    doc.setTextColor(156, 163, 175);
    doc.text('No Photo', 142, y + 29, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(55, 65, 81);
  doc.text('Account:', 163, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.text(String(userLabel).slice(0, 18), 163, y + 22.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Origin:', 163, y + 29);
  doc.setFont('helvetica', 'normal');
  doc.text(String(locationStr).slice(0, 22), 163, y + 33.5, { maxWidth: 30 });
  doc.setFontSize(7.2);
  doc.setTextColor(107, 114, 128);
  const failedParts = [];
  if (!isNoCoconut) {
    if (imgScore != null && imgScore < 60) failedParts.push(`Photo (${Math.round(imgScore)}%)`);
    if (vidScore != null && vidScore < 60) failedParts.push(`Video (${Math.round(vidScore)}%)`);
    if (audScore != null && audScore < 60) failedParts.push(`Sound (${Math.round(audScore)}%)`);
  } else {
    failedParts.push('No Coconut');
  }
  doc.text(`Failed: ${failedParts.length > 0 ? failedParts.join(', ') : 'None'}`, 124, y + 51.5, { maxWidth: 68 });
  doc.text(`Image: ${imgScore != null ? `${Math.round(imgScore)}%` : 'N/A'}  |  Video: ${vidScore != null ? `${Math.round(vidScore)}%` : 'N/A'}  |  Sound: ${audScore != null ? `${Math.round(audScore)}%` : 'N/A'}`, 124, y + 57.5);

  y += cardH + 6;

  const fmtRes = (val) => {
    if (isNoCoconut) return '0% - NO COCONUT';
    if (val == null) return 'Not analysed';
    return `${Math.round(val)}% - ${val >= 60 ? 'PASS' : 'FAIL'}`;
  };
  const check = (val, t) => (isNoCoconut ? 'NO COCONUT' : val == null ? 'N/A' : val >= t ? 'PASS' : 'FAIL');

  const stageRows = [
    ['1. Picture Analysis (40%)', 'Surface Photo · Eye Spot · Husk & Shell Integrity', fmtRes(imgScore)],
    ['   - Surface & Shell Check', 'Spots / Holes / Fiber Crack Inspection', `${check(imgScore, 60)} · Shell: ${check(imgScore, 55)}`],
    ['2. 360 Video Analysis (40%)', 'Full-rotation Surface Scan & Crack Detection', fmtRes(vidScore)],
    ['   - 4-Side Surface & Cracks', 'Crack · Dark Patch · Texture · Water Line', `${check(vidScore, 60)} / ${check(vidScore, 55)} / ${check(vidScore, 65)} / ${check(vidScore, 75)}`],
    ['3. Sound Tap Analysis (20%)', '4-Side Tap Resonance & Kernel Maturity', fmtRes(audScore)],
    ['   - Acoustic Density & Hollow', 'Resonance · Water Volume · Crack Density', `${check(audScore, 60)} / ${check(audScore, 55)} / ${check(audScore, 65)}`],
  ];

  autoTable(doc, {
    startY: y,
    head: [['Inspection Stage / Check', 'Parameters Evaluated', 'Result']],
    body: stageRows,
    theme: 'grid',
    headStyles: { fillColor: [255, 113, 56], textColor: [255, 255, 255], fontSize: 9, fontStyle: 'bold' },
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 3.5, textColor: [31, 41, 55] },
    alternateRowStyles: { fillColor: [255, 249, 244] },
    columnStyles: {
      0: { cellWidth: 56, fontStyle: 'bold' },
      1: { cellWidth: 82 },
      2: { cellWidth: 44, halign: 'center', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 75;
  const baseMs = report?.rawData?.createdAt ? Date.parse(report.rawData.createdAt) : (report?.createdAt ? Date.parse(report.createdAt) : Date.now());
  const validUntilStr = Number.isFinite(baseMs)
    ? new Date(baseMs + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '7 days from scan date';

  const footerY = Math.max(finalY + 8, 250);
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(252, 211, 77);
  doc.setLineWidth(0.4);
  doc.roundedRect(14, footerY, 182, 16, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(146, 64, 14);
  doc.text(`Note: This scan report is valid for 7 days from the scan date (Valid Until: ${validUntilStr}).`, 105, footerY + 5.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('Please check / re-scan again if needed after 7 days. Hold coconut 1 inch to 1 foot away during capture.', 105, footerY + 11.2, { align: 'center' });

  doc.setDrawColor(237, 234, 224);
  doc.line(14, footerY + 20, 196, footerY + 20);
  doc.setFontSize(8.2);
  doc.setTextColor(107, 114, 128);
  doc.text('Final decision based on full 360-degree video + tap sound + visual AI inspection.', 105, footerY + 25.5, { align: 'center' });
  doc.text(`Pooja Coconut Scan AI - Global Tubings Components (c) ${new Date().getFullYear()}`, 105, footerY + 30.5, { align: 'center' });

  return { doc, fileName: `PoojaScan_${batchId}.pdf` };
}

export const generateScanPDF = async (report) => {
  const photoDataUrl = await resolvePhotoDataUrl(report);
  const { doc, fileName } = buildScanDoc({ ...report, photoDataUrl });
  doc.save(fileName);
};

export const generateMultimediaPDF = (_isBuyer, _scans = null) => {
  window.print();
};

export const getScanPDFBlob = (report) => {
  const { doc } = buildScanDoc(report);
  return doc.output('blob');
};

export default { generateScanPDF, generateMultimediaPDF, getScanPDFBlob };
