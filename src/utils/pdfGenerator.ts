import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface GeneratePdfOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4';
  scale?: number;
  quality?: number;
}

/**
 * Generates a high-quality A4 PDF from an HTML element using html2canvas and jsPDF.
 * Handles multi-page content gracefully.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  options: GeneratePdfOptions = {}
): Promise<{ success: boolean; blob?: Blob; error?: any }> {
  const {
    filename = 'report.pdf',
    orientation = 'portrait',
    format = 'a4',
    scale = 2,
  } = options;

  try {
    // 1. Render DOM to high-res canvas
    const canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: element.scrollWidth || 1024,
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

    // Save and download file directly
    const safeFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    pdf.save(safeFilename);

    const blob = pdf.output('blob');
    return { success: true, blob };
  } catch (error) {
    console.error('Failed to generate PDF:', error);
    return { success: false, error };
  }
}
