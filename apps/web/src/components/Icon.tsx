import type { CSSProperties } from 'react';

export type IconName =
  | 'apps' | 'arrow_down' | 'bell' | 'chat_filled' | 'check' | 'chev_down' | 'chev_right' | 'clock' | 'close'
  | 'composer_plus' | 'copy' | 'edit' | 'file' | 'mic' | 'paperclip' | 'plus' | 'record' | 'save'
  | 'search' | 'share' | 'sidebar' | 'slack' | 'star' | 'voice_a' | 'voice_b'
  | 'camera' | 'image' | 'tasks'
  // inline extras not in the icon font export
  | 'arrow_up' | 'arrow_right' | 'stop' | 'more' | 'monitor' | 'refresh' | 'phone'
  | 'reply' | 'smile' | 'expand' | 'calculator' | 'external_link' | 'target';

const INLINE: Partial<Record<IconName, string>> = {
  bell: 'M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-5-1.5-2V10a5.5 5.5 0 0 0-4.5-5.42V4a1 1 0 0 0-2 0v.58A5.5 5.5 0 0 0 6.5 10v5L5 17a1 1 0 0 0 .8 1.6h12.4A1 1 0 0 0 19 17Z',
  phone: 'M7.2 3.2 9.7 7c.4.6.3 1.4-.2 1.9L8 10.3c1.1 2.5 3.2 4.6 5.7 5.7l1.4-1.5c.5-.5 1.3-.6 1.9-.2l3.8 2.5c.8.5 1 1.5.5 2.2l-1.2 1.7c-.5.7-1.3 1.1-2.1 1C10.1 20.5 3.5 13.9 2.3 6c-.1-.8.3-1.6 1-2.1L5 2.7c.7-.5 1.7-.3 2.2.5Z',
  camera: 'M9 5.5 10.4 3h3.2L15 5.5h3.5A3.5 3.5 0 0 1 22 9v8.5a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 17.5V9a3.5 3.5 0 0 1 3.5-3.5H9Zm3 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0-2a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z',
  image: 'M4.5 3h15A2.5 2.5 0 0 1 22 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18.5v-13A2.5 2.5 0 0 1 4.5 3Zm0 2a.5.5 0 0 0-.5.5v9.8l4.3-4.3a1 1 0 0 1 1.4 0l3.3 3.3 2.3-2.3a1 1 0 0 1 1.4 0l3.6 3.6V5.5a.5.5 0 0 0-.5-.5h-15ZM20 18.2l-3.8-3.8-2.3 2.3a1 1 0 0 1-1.4 0l-3.3-3.3L4 18.6c.13.25.31.4.5.4h15a.5.5 0 0 0 .5-.5v-.3ZM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  tasks: 'M10.6 5.3a1 1 0 0 1 .1 1.4l-4.4 5a1 1 0 0 1-1.5 0L3.3 10a1 1 0 1 1 1.5-1.4l.7.8 3.7-4.2a1 1 0 0 1 1.4-.1ZM13 7a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2h-7Zm-2.4 6.3a1 1 0 0 1 .1 1.4l-4.4 5a1 1 0 0 1-1.5 0l-1.5-1.7a1 1 0 0 1 1.5-1.4l.7.8 3.7-4.2a1 1 0 0 1 1.4-.1ZM13 15a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2h-7Z',
  arrow_right: 'M5 12a1 1 0 0 1 1-1h10.2l-4.3-4.3a1 1 0 0 1 1.4-1.4l6 6a1 1 0 0 1 0 1.4l-6 6a1 1 0 0 1-1.4-1.4l4.3-4.3H6a1 1 0 0 1-1-1Z',
  arrow_up: 'M12 4.5a1 1 0 0 1 .7.3l6 6a1 1 0 0 1-1.4 1.4L13 7.9V19a1 1 0 1 1-2 0V7.9l-4.3 4.3a1 1 0 1 1-1.4-1.4l6-6a1 1 0 0 1 .7-.3Z',
  stop: 'M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z',
  more: 'M5 10.25a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Zm7 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Zm7 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Z',
  monitor: 'M4.5 4h15A2.5 2.5 0 0 1 22 6.5v9a2.5 2.5 0 0 1-2.5 2.5H13v1.5h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3V18H4.5A2.5 2.5 0 0 1 2 15.5v-9A2.5 2.5 0 0 1 4.5 4Zm0 2a.5.5 0 0 0-.5.5v9c0 .28.22.5.5.5h15a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 0-.5-.5h-15Z',
  refresh: 'M12 4a8 8 0 0 1 7.2 4.5V6a1 1 0 1 1 2 0v5a1 1 0 0 1-1 1h-5a1 1 0 1 1 0-2h2.6A6 6 0 1 0 18 14.4a1 1 0 1 1 1.9.6A8 8 0 1 1 12 4Z',
  reply: 'M9.5 5 2.8 11.7a1 1 0 0 0 0 1.4L9.5 19.8a1 1 0 0 0 1.7-.7v-3.6c4.4 0 7.5 1.5 9 4.9.4-5.9-3.2-9.8-9-9.8V5.7a1 1 0 0 0-1.7-.7Z',
  smile: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM8 10.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Zm8 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5ZM12 15c1.8 0 3.4-1 4.1-2.6H7.9C8.6 14 10.2 15 12 15Z',
  expand: 'M9 3H4a1 1 0 0 0-1 1v5a1 1 0 0 0 2 0V6.4l4.3 4.3a1 1 0 0 0 1.4-1.4L6.4 5H9a1 1 0 0 0 0-2Zm6 18h5a1 1 0 0 0 1-1v-5a1 1 0 0 0-2 0v2.6l-4.3-4.3a1 1 0 0 0-1.4 1.4l4.3 4.3H15a1 1 0 0 0 0 2Z',
  calculator: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v16h10V4H7Zm1.5 2h7v3h-7V6Zm.5 5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm-4 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm-4 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  external_link: 'M14 3a1 1 0 1 0 0 2h3.6l-8.3 8.3a1 1 0 0 0 1.4 1.4L19 6.4V10a1 1 0 1 0 2 0V4a1 1 0 0 0-1-1h-6ZM5 5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a1 1 0 1 0-2 0v6H5V7h6a1 1 0 0 0 0-2H5Z',
  target: 'M12 2a1 1 0 0 1 1 1v1.06A8 8 0 0 1 19.94 11H21a1 1 0 1 1 0 2h-1.06A8 8 0 0 1 13 19.94V21a1 1 0 1 1-2 0v-1.06A8 8 0 0 1 4.06 13H3a1 1 0 1 1 0-2h1.06A8 8 0 0 1 11 4.06V3a1 1 0 0 1 1-1Zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm0 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
};

interface Props { name: IconName; size?: number; opacity?: number; className?: string; style?: CSSProperties; color?: string; fillRule?: 'evenodd' | 'nonzero' }

/** Single-color glyph from /assets/icons drawn as a CSS mask so it takes `currentColor`. */
export function Icon({ name, size = 16, opacity, className, style, color, fillRule }: Props) {
  const inline = INLINE[name];
  if (inline) {
    return (
      <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ opacity, color, flexShrink: 0, ...style }}>
        <path d={inline} fill="currentColor" fillRule={fillRule} />
      </svg>
    );
  }
  const url = `url(/assets/icons/${name}.svg)`;
  return (
    <span
      aria-hidden
      className={className}
      style={{
        display: 'inline-block', flexShrink: 0, width: size, height: size, opacity, color,
        backgroundColor: 'currentColor', WebkitMask: `${url} center / 100% 100% no-repeat`, mask: `${url} center / 100% 100% no-repeat`,
        ...style,
      }}
    />
  );
}
