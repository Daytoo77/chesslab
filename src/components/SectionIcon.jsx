import React from 'react';
import { BookOpen, CalendarCheck, ChartLine, Crown, ScanSearch, Swords, Target } from 'lucide-react';

const ICONS = { play: Swords, tactics: Target, openings: BookOpen, endgames: Crown, train: CalendarCheck, analyzer: ScanSearch, dashboard: ChartLine };

// One icon per section, used by the menu and by anything that links to a section.
export default function SectionIcon({ id, size = 18 }) {
  const I = ICONS[id] || Target;
  return <I size={size} strokeWidth={1.8} aria-hidden="true" />;
}
