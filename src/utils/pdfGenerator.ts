import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { downloadBlobFile } from './fileDownloader';

export interface GeneratePdfOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4';
  scale?: number;
  quality?: number;
  openInNewTab?: boolean;
}

/**
 * Generates a high-quality A4 PDF from an HTML element using html2canvas and jsPDF.
 * Handles multi-page content gracefully and uses robust mobile/desktop download mechanisms.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  options: GeneratePdfOptions = {}
): Promise<{ success: boolean; blob?: Blob; url?: string; filename?: string; error?: any }> {
  const {
    filename = 'report.pdf',
    orientation = 'portrait',
    format = 'a4',
    scale = 2,
    openInNewTab = false,
  } = options;

  try {
    // 1. Render DOM to high-res canvas
    const canvas = await html2canvas(element, {
      scale: Math.min(window.devicePixelRatio || 2, scale),
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: Math.max(element.scrollWidth || 1024, 1024),
    });

    const isLandscape = orientation === 'landscape';
    const pageWidth = isLandscape ? 297 : 210; // mm for A4
    const pageHeight = isLandscape ? 210 : 297; // mm for A4

    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    const pdf = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format,
      compress: true,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);

    let heightLeft = imgHeight;
    let position = 0;

    // Add first page
    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;

    // Add subsequent pages if content is taller than A4
    while (heightLeft > 2) {
      position = -(imgHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;
    }

    const safeFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    const blob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(blob);

    // Multi-tier download mechanism
    try {
      // 1. First attempt: standard jsPDF save
      pdf.save(safeFilename);
    } catch (saveErr) {
      console.warn('pdf.save failed, using downloadBlobFile fallback:', saveErr);
    }

    // 2. Guaranteed secondary trigger with Blob
    downloadBlobFile(blob, safeFilename, 'application/pdf');

    // 3. Optional open in new tab for direct print/preview if requested or mobile
    if (openInNewTab) {
      try {
        window.open(blobUrl, '_blank');
      } catch {}
    }

    return { success: true, blob, url: blobUrl, filename: safeFilename };
  } catch (error) {
    console.error('Failed to generate PDF:', error);
    return { success: false, error };
  }
}
