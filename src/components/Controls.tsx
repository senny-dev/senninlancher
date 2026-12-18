import type { CSSProperties, ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

export function Icon({ name, size, className }: { name: string; size?: number; className?: string }) {
  return (
    <span className={`ms ${className ?? ''}`} style={size ? { fontSize: size } : undefined} aria-hidden="true">
      {name}
    </span>
  );
}

type ButtonProps = HTMLMotionProps<'button'> & {
  variant?: 'filled' | 'tonal' | 'outlined' | 'text';
  icon?: string;
  children?: ReactNode;
};

export function Button({ variant = 'filled', icon, className, children, ...rest }: ButtonProps) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.96 }} {...rest} className={`btn ${variant} ${className ?? ''}`}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </motion.button>
  );
}

export function IconButton({ icon, label, onClick, className }: { icon: string; label: string; onClick: () => void; className?: string }) {
  return (
    <motion.button type="button" className={`icon-btn ${className ?? ''}`} aria-label={label} whileTap={{ scale: 0.9 }} onClick={onClick}>
      <Icon name={icon} />
    </motion.button>
  );
}

export function AppIcon({ icon, color, size = 56 }: { icon: string; color: string; size?: number }) {
  return (
    <span className="app-icon" style={{ '--app-color': color, '--ico': `${size}px` } as CSSProperties}>
      <span className="app-icon-glyph">
        <Icon name={icon} size={Math.round(size * 0.48)} />
      </span>
    </span>
  );
}
