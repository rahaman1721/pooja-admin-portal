export const generateScanPDF = async (_report) => {
  window.print();
};

export const generateMultimediaPDF = (_isBuyer, _scans = null) => {
  window.print();
};

export const getScanPDFBlob = (_report) => {
  return new Blob(['Pooja Scans Report'], { type: 'application/pdf' });
};

export default { generateScanPDF, generateMultimediaPDF, getScanPDFBlob };

