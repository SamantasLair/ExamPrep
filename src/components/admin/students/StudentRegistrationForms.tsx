'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Plus, Settings2, Database } from 'lucide-react';

interface StudentRegistrationFormsProps {
  manualId: string;
  setManualId: (val: string) => void;
  manualName: string;
  setManualName: (val: string) => void;
  generatingStu: boolean;
  onRegister: () => void;
  stuPrefix: string;
  setStuPrefix: (val: string) => void;
  stuCount: number | string;
  setStuCount: (val: string) => void;
  onGenerateStudents: () => void;
}

export function StudentRegistrationForms({
  manualId,
  setManualId,
  manualName,
  setManualName,
  generatingStu,
  onRegister,
  stuPrefix,
  setStuPrefix,
  stuCount,
  setStuCount,
  onGenerateStudents,
}: StudentRegistrationFormsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="border border-[#E6E4DD] shadow-2xs bg-card rounded-xl">
        <CardHeader className="p-4 border-b border-[#E6E4DD] bg-[#F8F7F4] pb-3">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <User className="w-4 h-4 text-[#1F5138]" /> Pendaftaran Tunggal
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-muted-foreground uppercase">ID Siswa (Unik)</Label>
            <Input placeholder="Cth: Budi-2024" value={manualId} onChange={(e) => setManualId(e.target.value)} className="h-8 text-xs bg-background rounded-lg border-[#E6E4DD]" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-muted-foreground uppercase">Nama Lengkap</Label>
            <Input placeholder="Cth: Budi Santoso" value={manualName} onChange={(e) => setManualName(e.target.value)} className="h-8 text-xs bg-background rounded-lg border-[#E6E4DD]" />
          </div>
          <Button onClick={onRegister} disabled={generatingStu || !manualId.trim() || !manualName.trim()} className="w-full h-8 text-xs font-semibold gap-1.5 rounded-lg shadow-2xs bg-[#23533B] hover:bg-[#1A3E2C] text-white">
            {generatingStu ? 'Memproses...' : <><Plus className="w-3.5 h-3.5" /> Daftarkan Siswa</>}
          </Button>
        </CardContent>
      </Card>

      <Card className="border border-[#E6E4DD] shadow-2xs bg-card rounded-xl">
        <CardHeader className="p-4 border-b border-[#E6E4DD] bg-[#F8F7F4] pb-3">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#1F5138]" /> Generate ID Massal
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Prefix</Label>
              <Input placeholder="SMA-" value={stuPrefix} onChange={e => setStuPrefix(e.target.value)} className="h-8 text-xs bg-background font-mono rounded-lg border-[#E6E4DD]" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Jumlah</Label>
              <Input type="number" placeholder="10" value={stuCount} onChange={e => setStuCount(e.target.value)} className="h-8 text-xs bg-background rounded-lg border-[#E6E4DD]" />
            </div>
          </div>
          <div className="text-[11px] text-muted-foreground bg-[#F8F7F4] p-2 rounded-lg border border-[#E6E4DD]">
            Sistem akan membuat: <strong className="font-mono text-foreground">{stuPrefix}001</strong> s/d <strong className="font-mono text-foreground">{stuPrefix}{String(stuCount).padStart(3, '0')}</strong>
          </div>
          <Button onClick={onGenerateStudents} disabled={generatingStu} className="w-full h-8 text-xs font-semibold bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs gap-1.5 rounded-lg">
            {generatingStu ? 'Mesin Bekerja...' : <><Database className="w-3.5 h-3.5" /> Generate Otomatis</>}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
