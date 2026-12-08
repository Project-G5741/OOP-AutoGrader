import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Interactive 3D Tilt Plaque Wrapper for Summary Cards (respects reduced motion).
 */
export function Plaque3DTilt({ children, className = '', style, onClick, onPointerInteract, title }) {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });

  const handleMove = (e) => {
    onPointerInteract?.();
    if (prefersReducedMotion) return;
    const box = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - box.left) / Math.max(1, box.width) - 0.5;
    const ny = (e.clientY - box.top) / Math.max(1, box.height) - 0.5;
    setTilt({ rx: -ny * 18, ry: nx * 20, hovered: true });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, hovered: false });
  };

  return (
    <div
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      title={title}
      style={{
        ...style,
        transformStyle: 'preserve-3d',
        transform: prefersReducedMotion
          ? undefined
          : `perspective(900px) rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg) translateY(${tilt.hovered ? -7 : 0}px) scale(${tilt.hovered ? 1.035 : 1})`,
        transition: tilt.hovered
          ? 'transform 90ms ease-out, box-shadow 180ms ease'
          : 'transform 280ms ease-out, box-shadow 220ms ease',
      }}
      className={className}
    >
      {children}
    </div>
  );
}
