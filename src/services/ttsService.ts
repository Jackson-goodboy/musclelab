import type { TtsConfig } from '../types';

export interface TtsResult {
  ok: boolean;
  providerUsed: TtsConfig['provider'];
  message: string;
}

let activeAudio: HTMLAudioElement | null = null;

function stopCurrentPlayback(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function playAudioBlob(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  activeAudio = audio;
  audio.onended = () => {
    URL.revokeObjectURL(url);
    if (activeAudio === audio) activeAudio = null;
  };
  audio.onerror = () => {
    URL.revokeObjectURL(url);
    if (activeAudio === audio) activeAudio = null;
  };
  await audio.play();
}

async function speakViaAzure(text: string, config: TtsConfig): Promise<TtsResult> {
  if (!config.azureKey.trim() || !config.azureRegion.trim()) {
    return {
      ok: false,
      providerUsed: 'none',
      message: 'Azure TTS 缺少 Subscription Key 或 Region，请在「设置」中补全配置。',
    };
  }

  const voice = config.azureVoice.trim() || 'en-US-AndrewMultilingualNeural';
  const endpoint = `https://${config.azureRegion.trim()}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const ssml = `<speak version="1.0" xml:lang="en-US"><voice name="${escapeXml(voice)}">${escapeXml(text)}</voice></speak>`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': config.azureKey.trim(),
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
    },
    body: ssml,
  });

  if (!response.ok) {
    throw new Error(`Azure TTS 请求失败 (HTTP ${response.status})`);
  }

  const blob = await response.blob();
  await playAudioBlob(blob);
  return { ok: true, providerUsed: 'azure', message: `已通过 Azure Neural (${voice}) 朗读` };
}

async function speakViaEdgeProxy(text: string, config: TtsConfig): Promise<TtsResult> {
  if (!config.edgeEndpoint.trim()) {
    return {
      ok: false,
      providerUsed: 'none',
      message: 'Edge TTS 未配置代理接口地址，请在「设置」中填写 Endpoint。',
    };
  }

  const response = await fetch(config.edgeEndpoint.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      voice: config.azureVoice.trim() || 'en-US-AndrewNeural',
    }),
  });

  if (!response.ok) {
    throw new Error(`Edge TTS 代理返回错误 (HTTP ${response.status})`);
  }

  const blob = await response.blob();
  await playAudioBlob(blob);
  return { ok: true, providerUsed: 'edge', message: '已通过 Edge TTS 代理朗读' };
}

function speakViaBrowser(text: string): TtsResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      ok: false,
      providerUsed: 'none',
      message: '当前浏览器不支持 Web Speech API。',
    };
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.startsWith('en-US') && /Samantha|Daniel|Natural|Google/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith('en'));
  if (preferred) utterance.voice = preferred;
  window.speechSynthesis.speak(utterance);
  return { ok: true, providerUsed: 'browser', message: '已通过本地浏览器语音朗读' };
}

async function playAudioUrl(url: string): Promise<void> {
  const audio = new Audio(url);
  activeAudio = audio;
  return new Promise((resolve, reject) => {
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      reject(new Error('内置音频加载失败'));
    };
    audio.play().then(resolve).catch(reject);
  });
}

async function speakViaBuiltinAudio(muscleId?: string): Promise<TtsResult | null> {
  if (!muscleId) return null;
  const safeId = muscleId.replace(/[^a-z0-9_]/gi, '');
  if (!safeId) return null;
  const url = `./audio/muscles/${safeId}.mp3`;
  await playAudioUrl(url);
  return {
    ok: true,
    providerUsed: 'builtin',
    message: '已播放内置 Neural 真人语音（en-US-Andrew）',
  };
}

/**
 * Pluggable TTS facade.
 * Defaults to pre-bundled studio-quality Microsoft Neural MP3 clips for zero-config offline playback,
 * while still supporting custom Azure Neural TTS or Edge TTS proxies.
 */
export async function speakAnatomyTerm(
  text: string,
  config: TtsConfig,
  muscleId?: string
): Promise<TtsResult> {
  stopCurrentPlayback();

  try {
    if (config.provider === 'azure') {
      const res = await speakViaAzure(text, config);
      if (res.ok) return res;
      if (muscleId) {
        const builtin = await speakViaBuiltinAudio(muscleId);
        if (builtin) return builtin;
      }
      if (!config.allowBrowserFallback) return res;
      return speakViaBrowser(text);
    }

    if (config.provider === 'edge') {
      const res = await speakViaEdgeProxy(text, config);
      if (res.ok) return res;
      if (muscleId) {
        const builtin = await speakViaBuiltinAudio(muscleId);
        if (builtin) return builtin;
      }
      if (!config.allowBrowserFallback) return res;
      return speakViaBrowser(text);
    }

    if (config.provider === 'browser') {
      return speakViaBrowser(text);
    }

    // Default ('builtin' or legacy 'none'): play pre-bundled Neural MP3 clip if available
    if (muscleId) {
      const builtin = await speakViaBuiltinAudio(muscleId);
      if (builtin) return builtin;
    }

    if (config.allowBrowserFallback) {
      return speakViaBrowser(text);
    }

    return {
      ok: false,
      providerUsed: 'none',
      message: '未找到该词条的内置语音，请在「设置 / 同步」中配置 Azure Neural / Edge TTS。',
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : '语音请求异常';
    if (muscleId && config.provider !== 'builtin') {
      try {
        const builtin = await speakViaBuiltinAudio(muscleId);
        if (builtin) {
          return {
            ...builtin,
            message: `${errMsg}，已自动切换至内置 Neural 语音。`,
          };
        }
      } catch {
        // Continue to fallback
      }
    }
    if (config.allowBrowserFallback) {
      const fallback = speakViaBrowser(text);
      return {
        ...fallback,
        message: `${errMsg}，已自动回退至本地语音朗读。`,
      };
    }
    return {
      ok: false,
      providerUsed: 'none',
      message: `${errMsg}。请检查网络或「设置 / 同步」中的 TTS 配置。`,
    };
  }
}
