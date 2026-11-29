import { useState, useMemo } from 'react';

export function useAdminPrint() {
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printColumns, setPrintColumns] = useState<'1' | '2'>('1');
  const [printFontSize, setPrintFontSize] = useState(14); // in px
  const [printGraphicScale, setPrintGraphicScale] = useState(100); // in percentage
  const [showPrintDiscussion, setShowPrintDiscussion] = useState(false);
  const [printPaperSize, setPrintPaperSize] = useState<'A4' | 'F4' | 'Custom'>('A4');
  const [customPaperWidth, setCustomPaperWidth] = useState(210); // in mm
  const [customPaperHeight, setCustomPaperHeight] = useState(297); // in mm
  const [printShowHeader, setPrintShowHeader] = useState(true);
  const [printCustomTitle, setPrintCustomTitle] = useState('');
  const [printSideBySide, setPrintSideBySide] = useState(false);
  const [printAnswersAtEnd, setPrintAnswersAtEnd] = useState(false);
  const [printAnswerStyle, setPrintAnswerStyle] = useState<'solid' | 'outlined' | 'minimalist' | 'boxed' | 'bracket'>('solid');
  const [printCompactLayout, setPrintCompactLayout] = useState(false);

  const printDocumentStyle = useMemo(() => {
    let w = 210, h = 297;
    if (printPaperSize === 'F4') { w = 215.9; h = 330.2; }
    else if (printPaperSize === 'Custom') { w = customPaperWidth; h = customPaperHeight; }
    return {
      css: `@media print { 
        @page { size: ${w}mm ${h}mm; margin: 15mm; } 
        html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; background: #ffffff !important; }
        body > *:not(.print-main-parent) { display: none !important; }
        .print-container-root { min-height: 0 !important; height: auto !important; overflow: visible !important; }
        .print-main-parent { height: auto !important; position: static !important; display: block !important; }
      }`,
      w, h
    };
  }, [printPaperSize, customPaperWidth, customPaperHeight]);

  return {
    showPrintModal,
    setShowPrintModal,
    printColumns,
    setPrintColumns,
    printFontSize,
    setPrintFontSize,
    printGraphicScale,
    setPrintGraphicScale,
    showPrintDiscussion,
    setShowPrintDiscussion,
    printPaperSize,
    setPrintPaperSize,
    customPaperWidth,
    setCustomPaperWidth,
    customPaperHeight,
    setCustomPaperHeight,
    printShowHeader,
    setPrintShowHeader,
    printCustomTitle,
    setPrintCustomTitle,
    printSideBySide,
    setPrintSideBySide,
    printAnswersAtEnd,
    setPrintAnswersAtEnd,
    printAnswerStyle,
    setPrintAnswerStyle,
    printCompactLayout,
    setPrintCompactLayout,
    printDocumentStyle,
  };
}
