import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick, hover = false }) => (
  <div
    onClick={onClick}
    className={`
      bg-charcoal-700 border border-charcoal-500 rounded-xl
      ${hover ? 'hover:border-gold/40 hover:shadow-lg hover:shadow-gold/5 transition-all duration-300 cursor-pointer' : ''}
      ${className}
    `}
  >
    {children}
  </div>
);
