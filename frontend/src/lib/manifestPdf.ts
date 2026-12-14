import { jsPDF } from 'jspdf';
import { WasteRequest } from '../contexts/WasteContext';
import { calculateRequestEnvironmentalImpact } from './environmentalScore';

const TEAL: [number, number, number] = [15, 118, 110];
const DARK: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [71, 85, 105];

export function downloadWasteManifestPdf(request: WasteRequest, hospitalName?: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const PAGE_W = 210;
  const MARGIN = 16;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  let y = 18;

  // Header Banner
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, PAGE_W, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('BIOMEDICAL WASTE DISPOSAL MANIFEST', MARGIN, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('AI-Powered Healthcare Waste Management System — Official Compliance Record', MARGIN, 23);
  doc.setFontSize(8.5);
  doc.text(`Generated: ${new Date().toLocaleString()}`, MARGIN, 29);

  y = 44;

  // Manifest ID & Hospital
  doc.setFillColor(240, 253, 250);
  doc.rect(MARGIN, y - 5, CONTENT_W, 14, 'F');
  doc.setTextColor(...TEAL);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Manifest ID: ${request.requestId || request.id}`, MARGIN + 4, y + 1);
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Hospital: ${hospitalName || 'Registered Healthcare Facility'}   |   Department: ${request.department}`,
    MARGIN + 4,
    y + 7
  );
  y += 18;

  // Section 1: Waste Details
  doc.setTextColor(...TEAL);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Waste & Collection Details', MARGIN, y);
  y += 6;

  const details: Array<[string, string]> = [
    ['Waste Category', request.type.toUpperCase()],
    ['Quantity', `${request.quantity} ${request.unit}`],
    ['Urgency Level', request.urgency.toUpperCase()],
    ['Status', request.status.toUpperCase()],
    ['Created At', new Date(request.createdAt).toLocaleString()],
    ['Completed At', request.completedAt ? new Date(request.completedAt).toLocaleString() : 'In Progress'],
    ['Assigned Collector', request.assignedStaffName || 'Certified Disposal Team'],
    ['Vehicle Unit', request.vehicleId || 'MED-UNIT-04'],
    ['Disposal Method', request.disposalMethod || 'Pending'],
    ['Disposal Facility', request.disposalLocation || 'Pending'],
  ];

  doc.setFontSize(9.5);
  details.forEach(([label, val], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(MARGIN, y - 4, CONTENT_W, 6.5, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MUTED);
    doc.text(`${label}:`, MARGIN + 3, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...DARK);
    doc.text(val, MARGIN + 55, y);
    y += 6.5;
  });

  if (request.instructions) {
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MUTED);
    doc.text('Special Handling Instructions:', MARGIN, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...DARK);
    const lines = doc.splitTextToSize(request.instructions, CONTENT_W);
    doc.text(lines, MARGIN, y);
    y += lines.length * 4.5 + 3;
  }

  // Section 2: Environmental Impact & SLA
  y += 4;
  const impact =
    request.environmentalImpact?.ecoScore !== undefined
      ? request.environmentalImpact
      : calculateRequestEnvironmentalImpact({
          wasteType: request.type,
          quantity: request.quantity,
          unit: request.unit,
          disposalMethod: request.disposalMethod,
          urgency: request.urgency,
          createdAt: request.createdAt,
          completedAt: request.completedAt,
        });

  doc.setTextColor(...TEAL);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Environmental Impact & SLA Compliance', MARGIN, y);
  y += 7;

  const metrics: Array<[string, string]> = [
    ['Normalized Weight', `${impact.weightKg ?? request.quantity} kg`],
    ['Carbon Footprint', `${(impact.carbonFootprint ?? 0).toFixed(2)} kg CO2e`],
    ['Estimated Disposal Cost', `$${(impact.costEstimate ?? 0).toFixed(2)}`],
    ['Recycling / Recovery Potential', `${Math.round((impact.recyclingPotential ?? 0) * 100)}%`],
    ['Composite Eco Score', `${impact.ecoScore ?? 85} / 100`],
    ['SLA Turnaround Compliance', impact.slaMet !== false ? 'ON TIME (COMPLIANT)' : 'OVERDUE'],
  ];

  doc.setFontSize(9.5);
  metrics.forEach(([label, val], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(240, 253, 250);
      doc.rect(MARGIN, y - 4, CONTENT_W, 6.5, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MUTED);
    doc.text(`${label}:`, MARGIN + 3, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...DARK);
    doc.text(val, MARGIN + 65, y);
    y += 6.5;
  });

  // Section 3: Chain-of-Custody Timeline
  if (request.trackingHistory && request.trackingHistory.length > 0) {
    y += 6;
    doc.setTextColor(...TEAL);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. Chain-of-Custody Timeline', MARGIN, y);
    y += 6;

    doc.setFontSize(8.8);
    request.trackingHistory.forEach((ev) => {
      if (y > 272) {
        doc.addPage();
        y = 18;
      }
      const ts = ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '';
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...DARK);
      doc.text(`• ${ev.label}`, MARGIN + 2, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...MUTED);
      doc.text(`${ev.note || ''}  (${ts})`, MARGIN + 48, y);
      y += 5.5;
    });
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Digitally certified by AI-Powered Healthcare Waste Management System', MARGIN, 288);

  const safeId = (request.requestId || request.id).replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Waste_Manifest_${safeId}.pdf`);
}

export function downloadSummaryReportPdf(
  requests: WasteRequest[],
  reportTitle: string,
  subtitle: string
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const PAGE_W = 210;
  const MARGIN = 16;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  let y = 44;

  doc.setFillColor(...TEAL);
  doc.rect(0, 0, PAGE_W, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(reportTitle, MARGIN, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(subtitle, MARGIN, 23);
  doc.setFontSize(8.5);
  doc.text(`Generated: ${new Date().toLocaleString()}   |   Total Records: ${requests.length}`, MARGIN, 29);

  const completed = requests.filter((r) => r.status === 'completed');
  const totalWeight = requests.reduce((sum, r) => sum + r.quantity, 0).toFixed(1);

  doc.setFillColor(240, 253, 250);
  doc.rect(MARGIN, y - 5, CONTENT_W, 12, 'F');
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `Total Requests: ${requests.length}   |   Completed: ${completed.length}   |   Total Quantity: ${totalWeight} units/kg`,
    MARGIN + 4,
    y + 2
  );
  y += 14;

  // Table Header
  doc.setFillColor(...TEAL);
  doc.rect(MARGIN, y - 4.5, CONTENT_W, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text('Request ID', MARGIN + 2, y);
  doc.text('Department', MARGIN + 34, y);
  doc.text('Waste Type', MARGIN + 72, y);
  doc.text('Qty', MARGIN + 106, y);
  doc.text('Status', MARGIN + 128, y);
  doc.text('Method', MARGIN + 150, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  requests.forEach((req, idx) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(MARGIN, y - 4, CONTENT_W, 6, 'F');
    }
    doc.setTextColor(...DARK);
    doc.text(req.requestId || req.id.slice(0, 10), MARGIN + 2, y);
    doc.text((req.department || 'General').slice(0, 18), MARGIN + 34, y);
    doc.text(req.type, MARGIN + 72, y);
    doc.text(`${req.quantity} ${req.unit}`, MARGIN + 106, y);
    doc.text(req.status, MARGIN + 128, y);
    doc.text((req.disposalMethod || '-').slice(0, 16), MARGIN + 150, y);
    y += 6;
  });

  doc.save(`${reportTitle.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`);
}
