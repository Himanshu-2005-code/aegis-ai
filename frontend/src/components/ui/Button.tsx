import React from 'react';

export default function Button({ children, className = '', ...props }: any) {
  return (
    <button className={`px-4 py-2 rounded-md bg-aegis-accent text-black font-semibold ${className}`} {...props}>
      {children}
    </button>
  );
}
