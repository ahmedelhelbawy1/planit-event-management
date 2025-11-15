import PDFDocument from 'pdfkit';
import fs from 'fs';

export const generateCertificatePDF = (studentName, workshopName, date, filePath) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(28).text('Certificate of Attendance', { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(16).text(`This certificate is awarded to`, { align: 'center' });
    doc.moveDown(1);

    doc.fontSize(22).text(studentName, { align: 'center' });
    doc.moveDown(1);

    doc.fontSize(16).text(`For attending the workshop:`, { align: 'center' });
    doc.moveDown(1);

    doc.fontSize(20).text(`"${workshopName}"`, { align: 'center' });
    doc.moveDown(1);

    doc.fontSize(14).text(`Date: ${new Date(date).toDateString()}`, { align: 'center' });

    doc.end();

    stream.on('finish', resolve);
    stream.on('error', reject);
  });
};
