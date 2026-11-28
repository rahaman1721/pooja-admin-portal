export const generateScanPDF = async (report) => {
  window.print();
};

export const generateMultimediaPDF = (isBuyer, scans = null) => {
  window.print();
};

export const getScanPDFBlob = (report) => {
  return new Blob(['Pooja Scans Report'], { type: 'application/pdf' });
};

export default { generateScanPDF, generateMultimediaPDF, getScanPDFBlob };

