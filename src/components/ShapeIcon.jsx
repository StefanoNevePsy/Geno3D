import React from 'react';

export default function ShapeIcon({ shapeId }) {
  switch (shapeId) {
    case 'pawn':
    case 'pebble':
    case 'arch':
      return (
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d={{
            pawn: 'M9 10a5 5 0 1 1 6 0q0 6 4 9v2H5v-2q4-3 4-9Z',
            pebble: 'M2 14C2 4 21 3 22 14C22 21 2 21 2 14Z',
            arch: 'M3 21V12a9 9 0 1 1 18 0v9h-5V12a4 4 0 0 0-8 0v9Z'
          }[shapeId]} />
        </svg>
      );
    case 'cylinder':
      return (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="12" cy="5" rx="7" ry="3" />
          <path d="M5 5v14c0 1.66 3.13 3 7 3s7-1.34 7-3V5" />
        </svg>
      );
    case 'cube':
      return (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="4" width="16" height="16" rx="2.5" />
        </svg>
      );
    case 'wedge':
      return (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12,3 21,20 3,20" />
        </svg>
      );
    case 'sphere':
      return (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="10" r="6.5" />
          <path d="M7 20h10M9 17h6" />
        </svg>
      );
    case 'token':
      return (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="12" cy="12" rx="9" ry="4.5" />
          <path d="M3 12v3c0 2.5 4 4.5 9 4.5s9-2 9-4.5v-3" />
        </svg>
      );
    case 'box':
    default:
      return (
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="6" y="2.5" width="12" height="19" rx="2" />
        </svg>
      );
  }
}
