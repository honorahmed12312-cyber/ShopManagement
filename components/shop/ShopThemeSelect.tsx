'use client';

import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import type { Lang } from './lang';

export type ShopThemeId =
  | 'classic'
  | 'bitepoint'
  | 'slate-gold'
  | 'cobalt-drive'
  | 'burgundy-glass';

const SHOP_THEME_KEY = 'shop_theme';

export const SHOP_THEMES: Array<{
  id: ShopThemeId;
  labelEn: string;
  labelUr: string;
}> = [
  { id: 'classic', labelEn: 'Slate Navy (Classic)', labelUr: 'سلیٹ نیوی (کلاسک)' },
  { id: 'bitepoint', labelEn: 'Forest Teal & Gold', labelUr: 'فاریسٹ ٹیل اور گولڈ' },
  { id: 'slate-gold', labelEn: 'Charcoal Pine & Brass', labelUr: 'چارکول پائن اور براس' },
  { id: 'cobalt-drive', labelEn: 'Graphite Cobalt', labelUr: 'گریفائٹ کوبالٹ' },
  { id: 'burgundy-glass', labelEn: 'Espresso Wine & Linen', labelUr: 'ایسپریسو وائن اور لینن' },
];

export function ShopThemeSelect({
  lang = 'en',
  variant = 'header',
}: {
  lang?: Lang;
  variant?: 'header' | 'drawer';
}) {
  const [theme, setTheme] = useState<ShopThemeId>('classic');
  const isUr = lang === 'ur';

  useEffect(() => {
    const saved = window.localStorage.getItem(SHOP_THEME_KEY) as ShopThemeId | null;
    const valid =
      saved && SHOP_THEMES.some((t) => t.id === saved) ? saved : 'classic';
    setTheme(valid);
    document.documentElement.setAttribute('data-shop-theme', valid);
  }, []);

  function handleChange(next: ShopThemeId) {
    setTheme(next);
    window.localStorage.setItem(SHOP_THEME_KEY, next);
    document.documentElement.setAttribute('data-shop-theme', next);
  }

  if (variant === 'drawer') {
    return (
      <div className="flex items-center gap-2 w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
        <Palette className="w-4 h-4 text-[#0F4C81] shrink-0" />
        <select
          aria-label={isUr ? 'تھیم تبدیل کریں' : 'Select shop theme'}
          value={theme}
          onChange={(e) => handleChange(e.target.value as ShopThemeId)}
          className={`flex-1 min-w-0 bg-transparent text-slate-800 text-xs font-bold outline-none cursor-pointer ${
            isUr ? 'font-urdu' : ''
          }`}
        >
          {SHOP_THEMES.map((item) => (
            <option
              key={item.id}
              value={item.id}
              className="text-slate-900 bg-white font-semibold"
            >
              {isUr ? item.labelUr : item.labelEn}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <label
      className="relative inline-flex items-center justify-center sm:justify-start gap-1 rounded-xl glass-pill-btn w-8 h-8 sm:w-auto sm:h-auto sm:px-2 sm:py-1 text-[11px] font-bold text-white cursor-pointer shrink-0"
      title={isUr ? 'تھیم منتخب کریں' : 'Select Theme'}
    >
      <Palette className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#FFD166] shrink-0" />
      <select
        aria-label={isUr ? 'تھیم تبدیل کریں' : 'Select shop theme'}
        value={theme}
        onChange={(e) => handleChange(e.target.value as ShopThemeId)}
        className={`absolute inset-0 opacity-0 w-full h-full sm:static sm:opacity-100 sm:w-auto sm:h-auto bg-transparent text-white text-[11px] font-bold outline-none cursor-pointer sm:pr-1 sm:max-w-[140px] ${
          isUr ? 'font-urdu' : ''
        }`}
      >
        {SHOP_THEMES.map((item) => (
          <option
            key={item.id}
            value={item.id}
            className="text-slate-900 bg-white font-semibold"
          >
            {isUr ? item.labelUr : item.labelEn}
          </option>
        ))}
      </select>
    </label>
  );
}
