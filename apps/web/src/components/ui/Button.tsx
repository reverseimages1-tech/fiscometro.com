import type { ButtonHTMLAttributes, ComponentChildren } from 'preact';
import { buttonClass, cx, type ButtonSize, type ButtonVariant } from '../../lib/ui';

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ComponentChildren;
};

/** primary / secondary / ghost, 48px tall by default (mobile tap target). */
export function Button({
  variant = 'primary',
  size = 'md',
  class: className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      class={cx(buttonClass(variant, size), typeof className === 'string' && className)}
      {...rest}
    >
      {children}
    </button>
  );
}
