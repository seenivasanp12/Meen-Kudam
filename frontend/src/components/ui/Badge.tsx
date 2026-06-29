import React from 'react';

type BadgeVariant = 'veg' | 'nonveg' | 'spicy' | 'bestseller' | 'chef' | 'offer' | 'default';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  veg: 'bg-green-900/40 text-green-400 border border-green-700',
  nonveg: 'bg-red-900/40 text-red-400 border border-red-700',
  spicy: 'bg-orange-900/40 text-orange-400 border border-orange-700',
  bestseller: 'bg-gold/20 text-gold border border-gold/40',
  chef: 'bg-purple-900/40 text-purple-300 border border-purple-700',
  offer: 'bg-green-600 text-white',
  default: 'bg-charcoal-500 text-cream/70',
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${variantStyles[variant]} ${className}`}
  >
    {children}
  </span>
);
