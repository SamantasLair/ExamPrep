'use client';

import React from 'react';
import { PrintModal } from '@/components/admin/modals/PrintModal';
import { useAdminDashboardVM } from '@/viewmodels/useAdminDashboardVM';

type VMType = ReturnType<typeof useAdminDashboardVM>;

interface AdminPrintContainerProps {
  vm: VMType;
}

export function AdminPrintContainer({ vm }: AdminPrintContainerProps) {
  if (!vm.showPrintModal) return null;

  return (
    <PrintModal
      onClose={() => vm.setShowPrintModal(false)}
      printDocumentStyle={vm.printDocumentStyle}
      printColumns={vm.printColumns}
      setPrintColumns={vm.setPrintColumns}
      printPaperSize={vm.printPaperSize}
      setPrintPaperSize={vm.setPrintPaperSize}
      customPaperWidth={vm.customPaperWidth}
      setCustomPaperWidth={vm.setCustomPaperWidth}
      customPaperHeight={vm.customPaperHeight}
      setCustomPaperHeight={vm.setCustomPaperHeight}
      showPrintDiscussion={vm.showPrintDiscussion}
      setShowPrintDiscussion={vm.setShowPrintDiscussion}
      printSideBySide={vm.printSideBySide}
      setPrintSideBySide={vm.setPrintSideBySide}
      printAnswersAtEnd={vm.printAnswersAtEnd}
      setPrintAnswersAtEnd={vm.setPrintAnswersAtEnd}
      printAnswerStyle={vm.printAnswerStyle}
      setPrintAnswerStyle={vm.setPrintAnswerStyle}
      printFontSize={vm.printFontSize}
      setPrintFontSize={vm.setPrintFontSize}
      printGraphicScale={vm.printGraphicScale}
      setPrintGraphicScale={vm.setPrintGraphicScale}
      printShowHeader={vm.printShowHeader}
      setPrintShowHeader={vm.setPrintShowHeader}
      printCompactLayout={vm.printCompactLayout}
      setPrintCompactLayout={vm.setPrintCompactLayout}
      printCustomTitle={vm.printCustomTitle}
      setPrintCustomTitle={vm.setPrintCustomTitle}
      examTitle={vm.examTitle}
      duration={vm.duration}
      questions={vm.questions}
    />
  );
}
