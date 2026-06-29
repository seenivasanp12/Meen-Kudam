import React from 'react';
import type { MenuItem } from '../../types';
import { MenuCard } from './MenuCard';

interface MenuSectionProps {
  title: string;
  items: MenuItem[];
  subtitle?: string;
}

export const MenuSection: React.FC<MenuSectionProps> = ({ title, items, subtitle }) => {
  if (items.length === 0) return null;

  return (
    <section className="mb-12">
      <div className="mb-6">
        <h2 className="text-2xl font-display font-bold text-cream">{title}</h2>
        {subtitle && <p className="text-cream/50 text-sm mt-1">{subtitle}</p>}
        <div className="mt-3 h-px bg-gradient-to-r from-gold/50 via-gold/20 to-transparent" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {items.map((item) => (
          <MenuCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
};
