'use client';

import {
  Dialog, DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Search, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

export interface CommandActionItem {
  id: string;
  label: string;
  desc: string;
  hotkey: string;
  icon: LucideIcon;
  iconColor?: string;
  destructive?: boolean;
  onSelect: () => void;
}

export interface ExamCommandPaletteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearchChange: (search: string) => void;
  actions: CommandActionItem[];
}

export function ExamCommandPaletteDialog({
  open,
  onOpenChange,
  search,
  onSearchChange,
  actions,
}: ExamCommandPaletteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-background/20 backdrop-blur-xs"
        className="max-w-lg p-0 rounded-2xl overflow-hidden border-border/80 shadow-2xl top-[25%] sm:top-[30%]"
      >
        {/* Search Header */}
        <div className="px-4 py-3 border-b border-border/60 flex items-center gap-3 bg-muted/20">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Ketik perintah atau lompat... (contoh: ragu, kosong, waktu, rasio)"
            className="flex-1 bg-transparent border-none outline-hidden text-xs text-foreground placeholder:text-muted-foreground"
            autoFocus
          />
          <kbd className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded border border-border/60 text-muted-foreground shrink-0">ESC</kbd>
        </div>

        {/* Actions List */}
        <div className="p-2 max-h-72 overflow-y-auto custom-scrollbar space-y-1 text-xs">
          {actions.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              Tidak ada aksi yang sesuai dengan &quot;{search}&quot;
            </div>
          ) : (
            actions.map(action => {
              const IconComponent = action.icon;
              return (
                <button
                  key={action.id}
                  onClick={action.onSelect}
                  className={cn(
                    "w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors group cursor-pointer",
                    action.destructive ? "hover:bg-destructive/10" : "hover:bg-muted/80"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <IconComponent className={cn("w-4 h-4", action.destructive ? "text-destructive" : action.iconColor || "text-primary")} />
                    <div>
                      <div className={cn("font-semibold", action.destructive ? "text-destructive" : "text-foreground")}>
                        {action.label}
                      </div>
                      <div className="text-[11px] text-muted-foreground">{action.desc}</div>
                    </div>
                  </div>
                  {action.destructive ? (
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-destructive" />
                  ) : (
                    <kbd className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded border border-border/60 text-muted-foreground">
                      {action.hotkey}
                    </kbd>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-border/60 bg-muted/20 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Tekan <kbd className="font-mono bg-muted px-1 rounded border border-border/60 text-[10px]">?</kbd> untuk melihat semua pintasan</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="h-6 text-[11px] rounded-lg"
          >
            Tutup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
