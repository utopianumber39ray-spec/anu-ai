import type { Row } from '@shared/types';
import { api } from '../lib/api';
import { sortedRows, useStore } from '../store';
import { voiceApi, type BrowserVoiceSession, type VoiceSession } from './api';
import { setV, useVoice, type Caption } from './state';

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface RecognitionErrorEvent { error?: string }
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionConstructor = new () => Recognition;

export function browserSpeechSupported() {
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return Boolean((w.SpeechRecognition ?? w.webkitSpeechRecognition) && window.speechSynthesis && window.SpeechSynthesisUtterance);
}

export class BrowserVoiceCall {
  ended = false;
  private recognition: Recognition | null = null;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private replyTimer: ReturnType<typeof setTimeout> | null = null;
  private unsubscribe: (() => void) | null = null;
  private session: BrowserVoiceSession | null = null;
  private sending = false;
  private speaking = false;
  private turn = 0;
  private utterance: SpeechSynthesisUtterance | null = null;

  constructor(readonly botId: string, private readonly onRealtime: (session: VoiceSession) => void) {}

  levels() {
    const state = useVoice.getState();
    return { out: state.speaking ? 0.72 : 0, mic: state.listening && !state.muted ? 0.42 : 0 };
  }

  async start() {
    setV({ status: 'connecting', botId: this.botId, callId: null, muted: false, speaking: false, listening: false, thinking: false, working: [], captions: [], error: null, startedAt: null });
    if (!browserSpeechSupported()) {
      this.end('هذا المتصفح لا يدعم التعرف الصوتي والنطق معاً. استخدم إصداراً حديثاً من Chrome أو Edge.');
      return;
    }
    try {
      const session = await voiceApi.session(this.botId);
      if (this.ended) return;
      if (!('browser' in session)) {
        this.ended = true;
        this.onRealtime(session);
        return;
      }
      this.session = session;
      setV({ status: 'live', callId: session.callId, startedAt: Date.now() });
      this.listen();
    } catch (error) {
      this.end((error as Error).message || 'تعذر بدء المكالمة');
    }
  }

  setMuted(muted: boolean) {
    setV({ muted, listening: muted ? false : useVoice.getState().listening });
    if (muted) this.recognition?.stop();
    else if (!this.sending && !this.speaking) this.listen();
  }

  private recognitionConstructor(): RecognitionConstructor {
    const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    return (w.SpeechRecognition ?? w.webkitSpeechRecognition)!;
  }

  private listen() {
    if (this.ended || this.sending || this.speaking || useVoice.getState().muted || this.recognition) return;
    const recognition = new (this.recognitionConstructor())();
    this.recognition = recognition;
    recognition.continuous = false;
    recognition.interimResults = true;
    const bot = useStore.getState().bots.find(item => item.id === this.botId);
    const configured = bot?.voiceLanguage ?? 'auto';
    recognition.lang = configured === 'auto' ? navigator.language || 'ar-SA' : configured === 'ar' ? 'ar-SA' : configured === 'en' ? 'en-US' : configured;
    recognition.onstart = () => {
      if (!this.ended && this.recognition === recognition) setV({ listening: true, thinking: false });
    };
    recognition.onresult = event => {
      if (this.ended || this.sending) return;
      let interim = '';
      let final = '';
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        if (result.isFinal) final += result[0].transcript;
        else interim += result[0].transcript;
      }
      if (interim.trim()) this.caption(`voice-user-${this.turn}`, 'user', interim.trim(), false);
      if (final.trim()) {
        const text = final.trim();
        this.caption(`voice-user-${this.turn}`, 'user', text, true);
        this.turn += 1;
        this.sending = true;
        setV({ listening: false, thinking: true });
        recognition.stop();
        void this.submit(text);
      }
    };
    recognition.onerror = event => {
      if (this.ended || this.recognition !== recognition) return;
      setV({ listening: false });
      if (event.error === 'aborted' || event.error === 'no-speech') return;
      const message = event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'حُظر الوصول إلى الميكروفون أو خدمة التعرف الصوتي. اسمح به في إعدادات المتصفح.'
        : event.error === 'audio-capture' ? 'لم يتم العثور على ميكروفون صالح.'
          : event.error === 'network' ? 'تعذر الوصول إلى خدمة التعرف الصوتي في المتصفح. تحقق من الاتصال.'
            : 'تعذر التعرف على الصوت. حاول مرة أخرى.';
      this.end(message);
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.recognition = null;
      setV({ listening: false });
      if (!this.ended && !this.sending && !this.speaking && !useVoice.getState().muted) {
        this.restartTimer = setTimeout(() => this.listen(), 180);
      }
    };
    try {
      recognition.start();
    } catch {
      this.recognition = null;
      this.end('تعذر تشغيل التعرف الصوتي في هذا المتصفح.');
    }
  }

  private async submit(text: string) {
    try {
      const { row } = await api.send(this.botId, text);
      if (this.ended) return;
      useStore.getState().upsertRows(this.botId, row.generation, [row]);
      setV({ working: [{ seq: row.seq, request: text }] });
      const reply = await this.waitForReply(row.seq);
      if (this.ended) return;
      const textReply = reply.body.type === 'message' ? reply.body.text : '';
      if (!textReply.trim()) throw new Error('لم يرسل الوكيل رداً نصياً');
      this.caption(`voice-assistant-${reply.body.type === 'message' ? reply.body.id ?? reply.seq : reply.seq}`, 'assistant', textReply, true);
      setV({ thinking: false });
      this.speak(textReply);
    } catch (error) {
      this.end((error as Error).message || 'تعذر الحصول على رد الوكيل');
    }
  }

  private waitForReply(afterSeq: number): Promise<Row> {
    const find = () => sortedRows(useStore.getState().transcripts[this.botId]).find(row => row.seq > afterSeq && row.body.type === 'message' && row.body.role === 'assistant' && !row.body.streaming);
    const existing = find();
    if (existing) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      this.unsubscribe = useStore.subscribe((state, previous) => {
        if (state.transcripts[this.botId] === previous.transcripts[this.botId]) return;
        const reply = find();
        if (!reply) return;
        this.clearReplyWait();
        resolve(reply);
      });
      this.replyTimer = setTimeout(() => {
        this.clearReplyWait();
        reject(new Error('انتهت مهلة رد الوكيل. يمكنك متابعة النص في المحادثة أو بدء مكالمة جديدة.'));
      }, 180000);
    });
  }

  private clearReplyWait() {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.replyTimer) clearTimeout(this.replyTimer);
    this.replyTimer = null;
  }

  private speak(text: string) {
    const utterance = new SpeechSynthesisUtterance(spokenText(text));
    this.utterance = utterance;
    const bot = useStore.getState().bots.find(item => item.id === this.botId);
    const configured = bot?.voiceLanguage ?? 'auto';
    utterance.lang = configured === 'auto' ? navigator.language || 'ar-SA' : configured === 'ar' ? 'ar-SA' : configured === 'en' ? 'en-US' : configured;
    utterance.rate = Math.max(0.5, Math.min(2, bot?.voiceSpeed ?? 1));
    const voice = window.speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith(utterance.lang.slice(0, 2).toLowerCase()));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      if (this.ended || this.utterance !== utterance) return;
      this.speaking = true;
      setV({ speaking: true, thinking: false, working: [] });
    };
    utterance.onend = () => {
      if (this.utterance !== utterance) return;
      this.utterance = null;
      this.speaking = false;
      this.sending = false;
      setV({ speaking: false, working: [] });
      this.listen();
    };
    utterance.onerror = () => {
      if (this.ended || this.utterance !== utterance) return;
      this.end('تعذر نطق رد الوكيل في هذا المتصفح.');
    };
    window.speechSynthesis.speak(utterance);
  }

  private caption(id: string, role: Caption['role'], text: string, final: boolean) {
    const captions = useVoice.getState().captions;
    const index = captions.findIndex(item => item.id === id);
    if (index < 0) setV({ captions: [...captions, { id, role, text, final }].slice(-200) });
    else {
      const copy = captions.slice();
      copy[index] = { ...copy[index], text, final };
      setV({ captions: copy });
    }
  }

  end(error?: string) {
    if (this.ended) return;
    this.ended = true;
    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.clearReplyWait();
    if (this.recognition) {
      this.recognition.onend = null;
      this.recognition.onerror = null;
      this.recognition.onresult = null;
      try { this.recognition.abort(); } catch { /* already stopped */ }
      this.recognition = null;
    }
    if (this.utterance) this.utterance.onend = null;
    this.utterance = null;
    try { window.speechSynthesis?.cancel(); } catch { /* unavailable */ }
    this.speaking = false;
    this.sending = false;
    if (error) {
      setV({ status: 'error', error, speaking: false, listening: false, thinking: false, working: [] });
      setTimeout(() => {
        if (useVoice.getState().status === 'error' && useVoice.getState().callId === this.session?.callId) setV({ status: 'idle', botId: null, error: null });
      }, 6000);
    } else {
      setV({ status: 'idle', botId: null, callId: null, speaking: false, listening: false, thinking: false, working: [], startedAt: null });
    }
  }
}

function spokenText(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, ' يوجد كود في المحادثة. ')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/[*_~`#>]/g, '')
    .trim();
}
