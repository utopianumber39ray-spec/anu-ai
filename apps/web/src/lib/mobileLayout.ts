import { useMediaQuery } from './useMediaQuery';

export const mobilePreview = new URLSearchParams(location.search).get('view') === 'mobile';

export function isMobileLayout() {
  return mobilePreview || window.matchMedia('(max-width: 600px)').matches;
}

export function useMobileLayout() {
  return useMediaQuery('(max-width: 600px)') || mobilePreview;
}
