'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import type { StudentRow } from '@/lib/types';
import { User } from 'lucide-react';
import { AnimeBox } from '@/components/ui/AnimeBox';

interface StudentLoginProps {
  onLogin: (student: StudentRow) => void;
}

export function StudentLogin({ onLogin }: StudentLoginProps) {
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim()) return;
    setLoading(true);
    setError('');

    const input = studentId.trim();

    let { data, error: dbErr } = await supabase
      .from('students')
      .select('*')
      .eq('id', input)
      .single();

    if (!data) {
      const { data: nameData } = await supabase
        .from('students')
        .select('*')
        .ilike('name', input)
        .single();
      if (nameData) {
        data = nameData;
        dbErr = null;
      }
    }

    if (dbErr || !data) {
      setError('ID atau nama siswa tidak ditemukan atau belum terdaftar.');
      setLoading(false);
      return;
    }

    onLogin(data as StudentRow);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/20 p-4 relative overflow-hidden">

      <AnimeBox 
        preset="pop" 
        duration={500} 
        className="w-full max-w-sm bg-card p-6 sm:p-7 rounded-xl shadow-xs border border-border/70 text-center z-10"
      >
        <AnimeBox 
          preset="slide-down" 
          delay={150} 
          duration={450} 
          ease="outBack"
          className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4 text-primary cursor-default transition-transform hover:scale-105"
        >
          <User className="w-7 h-7" />
        </AnimeBox>
        
        <h1 className="text-xl font-semibold mb-1.5 tracking-tight text-foreground">Portal Siswa</h1>
        <p className="text-xs text-muted-foreground mb-6">Masukkan ID Siswa Anda untuk memulai sesi asesmen.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Input 
              placeholder="Contoh: EXA-001" 
              value={studentId}
              onChange={(e) => setStudentId(e.target.value.toUpperCase())}
              className="text-center font-mono text-base uppercase h-11 rounded-lg border focus-visible:ring-offset-1 transition-all"
              disabled={loading}
              autoComplete="off"
            />
            {error && (
              <AnimeBox preset="fade-up" duration={250} className="text-xs text-destructive mt-1.5 font-medium">
                {error}
              </AnimeBox>
            )}
          </div>
          <div>
            <Button type="submit" className="w-full h-11 text-xs font-medium rounded-lg shadow-2xs" disabled={loading}>
              {loading ? 'Mencocokkan...' : 'Masuk Sekarang'}
            </Button>
          </div>
        </form>
      </AnimeBox>
    </div>
  );
}
