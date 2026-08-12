import React from 'react';

export default function Card({ children, className = '' }: any) {
  return (
    <div className={`rounded-lg p-4 bg-opacity-20 ${className} rounded-glass`}>
      {children}
    </div>
  );
}
