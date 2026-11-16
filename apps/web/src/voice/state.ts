import { create } from 'zustand';

export interface Caption { id: string; role: 'user' | 'assistant'; text: string; final: boolean }
export type CallStatus = 'idle' | 'connecting' | 'live' | 'ending' | 'error';

export interface VoiceState {
  status: CallStatus;
  botId: string | null;
  callId: string | null;
  muted: boolean;
  speaking: boolean;
  listening: boolean;
  thinking: boolean;
  working: { seq: number; request: string }[];
  captions: Caption[];
  error: string | null;
  startedAt: number | null;
}

export const useVoice = create<VoiceState>(() => ({
  status: 'idle', botId: null, callId: null, muted: false, speaking: false, listening: false, thinking: false,
  working: [], captions: [], error: null, startedAt: null,
}));

export const setV = (patch: Partial<VoiceState>) => useVoice.setState(patch);
export const isCallActive = (state: VoiceState = useVoice.getState()) => state.status === 'connecting' || state.status === 'live';
