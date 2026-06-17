/**
 * Animation and transition utilities
 */

export const animations = {
  // Fade in animation
  fadeIn: 'animate-in fade-in duration-200',

  // Slide in from bottom
  slideUp: 'animate-in slide-in-from-bottom-4 duration-300',

  // Scale in
  scaleIn: 'animate-in zoom-in-95 duration-200',

  // Fade out animation
  fadeOut: 'animate-out fade-out duration-150',

  // Slide out to bottom
  slideDown: 'animate-out slide-out-to-bottom-4 duration-200',

  // Scale out
  scaleOut: 'animate-out zoom-out-95 duration-150',
};

export const transitions = {
  // Default transition for most interactive elements
  default: 'transition-all duration-200 ease-in-out',

  // Fast transition for hover effects
  fast: 'transition-all duration-150 ease-in-out',

  // Slow transition for large layout changes
  slow: 'transition-all duration-300 ease-in-out',

  // Colors only
  colors: 'transition-colors duration-200 ease-in-out',

  // Transform only
  transform: 'transition-transform duration-200 ease-in-out',

  // Opacity only
  opacity: 'transition-opacity duration-200 ease-in-out',
};

export const easings = {
  // Spring-like easing for playful interactions
  spring: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',

  // Smooth ease for natural movements
  smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',

  // Ease out for elements appearing
  out: 'cubic-bezier(0, 0, 0.2, 1)',

  // Ease in for elements disappearing
  in: 'cubic-bezier(0.4, 0, 1, 1)',
};

/**
 * Stagger animation delay for lists
 */
export function getStaggerDelay(index: number, delayMs = 50): string {
  return `${index * delayMs}ms`;
}

/**
 * Loading shimmer effect classes
 */
export const shimmer = 'relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent';

/**
 * Pulse effect for status indicators
 */
export const pulse = 'animate-pulse';

/**
 * Spin effect for loading indicators
 */
export const spin = 'animate-spin';

/**
 * Bounce effect for attention
 */
export const bounce = 'animate-bounce';
