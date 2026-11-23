import { useMediaQuery } from './useMediaQuery';

export const mobilePreview = new URLSearchParams(location.search).get('view') === 'mobile';

/**
 * The three-column shell needs 350px sidebar + 424px chat floor + gutters.
 * Below 880px the roster/chat split would clip, so the JS layout switches to
 * the single-pane mobile mode instead. Keep this in sync with shell.css.
 */
export const MOBILE_BREAKPOINT = 880;
const mobileQuery = `(max-width: ${MOBILE_BREAKPOINT}px)`;

export function isMobileLayout() {
  return mobilePreview || window.matchMedia(mobileQuery).matches;
}

export function useMobileLayout() {
  return useMediaQuery(mobileQuery) || mobilePreview;
}
