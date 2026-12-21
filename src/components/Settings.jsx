import React, { useState } from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group.jsx';
import { isMuted, setMuted } from '../sounds.js';
import { useStats } from '../store.js';
import { useSettings, BOARD_THEMES, themeById } from '../settings.js';
import { exportBackup, importBackup } from '../backup.js';

function Row({ label, title, children }) {
  return <label className="settings-row" title={title}><span>{label}</span>{children}</label>;
}

function Choice({ label, value, onChange, options }) {
  return (
    <Row label={label}>
      <Select value={String(value)} onValueChange={onChange}>
        <SelectTrigger size="sm" className="min-w-28" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent position="popper" align="end">
          {options.map(([v, text]) => <SelectItem key={v} value={String(v)}>{text}</SelectItem>)}
        </SelectContent>
      </Select>
    </Row>
  );
}

function download() {
  const blob = new Blob([JSON.stringify(exportBackup(localStorage), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `chesslab-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function restore() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.onchange = () => {
    const f = input.files && input.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      let res;
      try { res = importBackup(JSON.parse(reader.result), localStorage); }
      catch { res = { ok: false, error: 'Could not read that file as JSON.' }; }
      if (res.ok) { alert('Backup restored — reloading.'); location.reload(); }
      else alert(res.error);
    };
    reader.readAsText(f);
  };
  input.click();
}

export default function Settings() {
  const settings = useSettings();
  const { blindfold, toggleBlindfold } = useStats();
  const [muted, setMutedState] = useState(isMuted());
  const toggle = (k, label, title) => (
    <Row label={label} title={title}>
      <Switch checked={settings[k]} onCheckedChange={(v) => settings.set({ [k]: v })} />
    </Row>
  );
  return (
    <>
      <h3>Settings</h3>
      <div className="settings-row settings-block">
        <span id="board-theme">Board theme</span>
        <ToggleGroup type="single" spacing={1.5} className="w-full flex-wrap" aria-labelledby="board-theme"
          value={settings.boardTheme} onValueChange={(v) => v && settings.set({ boardTheme: v })}>
          {BOARD_THEMES.map(({ id }) => themeById(id, settings.appTheme)).map((t) => (
            <ToggleGroupItem key={t.id} value={t.id} className="swatch" title={t.name} aria-label={t.name}>
              <span style={{ background: t.light }} /><span style={{ background: t.dark }} />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <Choice label="App theme" value={settings.appTheme} onChange={(v) => settings.set({ appTheme: v })} options={[['light', 'Light'], ['dark', 'Dark']]} />
      <Choice label="Pieces" value={settings.pieceSet} onChange={(v) => settings.set({ pieceSet: v })} options={[['classic', 'Classic'], ['unicode', 'Unicode']]} />
      {toggle('showLegal', 'Show legal moves')}
      {toggle('coords', 'Board coordinates')}
      {toggle('autoQueen', 'Always promote to queen')}
      <Choice label="Piece animation" value={settings.animMs} onChange={(v) => settings.set({ animMs: +v })} options={[[0, 'Off'], [160, 'Fast'], [280, 'Normal'], [420, 'Slow']]} />
      <Choice label="Board highlights" value={settings.boardHl} onChange={(v) => settings.set({ boardHl: v })} options={[['subtle', 'Subtle'], ['normal', 'Normal'], ['bold', 'Bold']]} />
      <Choice label="Text size" value={settings.uiScale} onChange={(v) => settings.set({ uiScale: +v })} options={[[90, 'Compact'], [100, 'Normal'], [112, 'Large']]} />
      {toggle('cbSafe', 'Colorblind-safe colors', 'Okabe-Ito palette for move classifications')}
      <Row label="Sounds"><Switch checked={!muted} onCheckedChange={(v) => { setMuted(!v); setMutedState(!v); }} /></Row>
      <Row label="Blindfold mode"><Switch checked={blindfold} onCheckedChange={toggleBlindfold} /></Row>
      <label className="settings-row settings-block">
        <span>Gemini API key <span style={{ color: 'var(--sub)' }}>· AI coach</span></span>
        <input type="password" className="key-input" placeholder="stored only on this device"
          value={settings.geminiKey} onChange={(e) => settings.set({ geminiKey: e.target.value })} />
      </label>
      <div className="settings-row settings-block">
        <span>Progress backup <span style={{ color: 'var(--sub)' }}>· all stats & settings</span></span>
        <div className="btn-row" style={{ marginTop: 6 }}>
          <button className="btn btn-mini" onClick={download}>Export</button>
          <button className="btn btn-mini" onClick={restore}>Import</button>
        </div>
      </div>
      <PopoverPrimitive.Close className="btn" style={{ width: '100%', marginTop: 8 }}>Done</PopoverPrimitive.Close>
    </>
  );
}
