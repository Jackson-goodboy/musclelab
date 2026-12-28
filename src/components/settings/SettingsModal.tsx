import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { speakAnatomyTerm } from '../../services/ttsService';
import type { SyncConfig, TtsConfig, TtsProvider } from '../../types';

interface SettingsModalProps {
  open: boolean;
  ttsConfig: TtsConfig;
  syncConfig: SyncConfig;
  syncBusy: boolean;
  onClose: () => void;
  onChangeTtsConfig: (next: TtsConfig) => void;
  onChangeSyncConfig: (next: SyncConfig) => void;
  onSyncSmart: () => Promise<string>;
  onSyncPull: () => Promise<string>;
  onSyncPush: () => Promise<string>;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onResetSeed: () => void;
  onClearAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  ttsConfig,
  syncConfig,
  syncBusy,
  onClose,
  onChangeTtsConfig,
  onChangeSyncConfig,
  onSyncSmart,
  onSyncPull,
  onSyncPush,
  onExportBackup,
  onImportBackup,
  onResetSeed,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const patchTts = (partial: Partial<TtsConfig>) =>
    onChangeTtsConfig({ ...ttsConfig, ...partial });

  const patchSync = (partial: Partial<SyncConfig>) =>
    onChangeSyncConfig({ ...syncConfig, ...partial });

  const runSyncAction = async (fn: () => Promise<string>) => {
    try {
      const msg = await fn();
      setFeedback({ ok: true, text: msg });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : '云端同步失败，请检查网络或 Token。',
      });
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup(text);
      setFeedback({ ok: true, text: '已成功导入 JSON 备份并恢复全部数据。' });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : '导入失败，请检查 JSON 文件格式。',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleTestTts = async () => {
    const res = await speakAnatomyTerm(
      'Pectoralis major, clavicular head',
      ttsConfig,
      'sample_test'
    );
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div
      className="pt-safe pb-safe fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="设置与数据管理"
    >
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#232A35] bg-[#11151B] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232A35] pb-3">
          <h2 className="text-lg font-bold text-[#F3F5F8]">设置与离线数据管理</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#939EAE] hover:bg-[#1E2530] hover:text-[#F3F5F8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
              feedback.ok
                ? 'border-[#1E3A2A] bg-[#102318] text-[#4ADE80]'
                : 'border-[#3C1618] bg-[#241012] text-[#F87171]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Section 0: GitHub Private Gist Cloud Sync */}
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#F3F5F8]">
              <Cloud className="h-4 w-4 text-[#C8F542]" />
              跨设备自动同步（GitHub 私有 Gist）
            </h3>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={syncConfig.enabled}
                onChange={(e) => patchSync({ enabled: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#C8F542]"
              />
              <span>启用云同步</span>
            </label>
          </div>

          <p className="text-xs text-[#939EAE]">
            在 GitHub 生成仅含 <code className="text-[#F3F5F8]">gist</code> 权限的 Personal Access Token 填入即可；Token 仅存本机浏览器，绝不会上传或导出。第二台设备填入同一 Token 后自动发现云端私有 Gist。
          </p>

          <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#1E2530] bg-[#090B0E] p-3">
            <div>
              <label className="block text-xs text-[#939EAE]">GitHub Token（需 gist 权限）</label>
              <input
                type="password"
                value={syncConfig.githubToken}
                onChange={(e) => patchSync({ githubToken: e.target.value })}
                placeholder="ghp_xxxx...（仅保存在当前设备 localStorage）"
                className="mt-1 w-full rounded border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#939EAE]">Gist ID（可选，留空自动发现或创建）</label>
              <input
                type="text"
                value={syncConfig.gistId}
                onChange={(e) => patchSync({ gistId: e.target.value })}
                placeholder="首次同步后自动填充"
                className="tabular-nums mt-1 w-full rounded border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={syncConfig.autoSync}
                onChange={(e) => patchSync({ autoSync: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#C8F542]"
              />
              <span>修改数据后自动推送（2.5 秒防抖），打开应用与断网重连时自动同步</span>
            </label>

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
              <button
                type="button"
                disabled={syncBusy || !syncConfig.githubToken.trim()}
                onClick={() => runSyncAction(onSyncSmart)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#C8F542] px-2.5 py-2 text-xs font-semibold text-[#090B0E] hover:opacity-90 disabled:opacity-40"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
                智能同步
              </button>
              <button
                type="button"
                disabled={syncBusy || !syncConfig.githubToken.trim()}
                onClick={() => runSyncAction(onSyncPull)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#333D4D] bg-[#171C24] px-2.5 py-2 text-xs font-medium text-[#F3F5F8] hover:border-[#C8F542] disabled:opacity-40"
              >
                <CloudDownload className="h-3.5 w-3.5" />
                拉取云端
              </button>
              <button
                type="button"
                disabled={syncBusy || !syncConfig.githubToken.trim()}
                onClick={() => runSyncAction(onSyncPush)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#333D4D] bg-[#171C24] px-2.5 py-2 text-xs font-medium text-[#F3F5F8] hover:border-[#C8F542] disabled:opacity-40"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                推送云端
              </button>
            </div>

            {syncConfig.lastSyncedAt && (
              <div className="tabular-nums text-[11px] text-[#647084]">
                上次同步：{new Date(syncConfig.lastSyncedAt).toLocaleString('zh-CN')}
              </div>
            )}
          </div>
        </div>

        {/* Section 1: Data Backup & Seed Management */}
        <div className="mt-6 space-y-3 border-t border-[#232A35] pt-5">
          <h3 className="text-sm font-semibold text-[#F3F5F8]">
            本地持久化与 JSON 备份（localStorage + IndexedDB）
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                setFeedback({ ok: true, text: '已导出全量 JSON 备份文件（不含 TTS 密钥）。' });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#333D4D] bg-[#171C24] px-3 py-2.5 text-xs font-semibold text-[#F3F5F8] hover:border-[#C8F542] hover:text-[#C8F542]"
            >
              <Download className="h-4 w-4" />
              导出全量备份 JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#333D4D] bg-[#171C24] px-3 py-2.5 text-xs font-semibold text-[#F3F5F8] hover:border-[#C8F542] hover:text-[#C8F542]"
            >
              <Upload className="h-4 w-4" />
              导入备份 JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                onResetSeed();
                setConfirmClear(false);
                setFeedback({
                  ok: true,
                  text: '已恢复 2 周示例训练日志与 3 套预置健身食谱。',
                });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#3D4B61]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              恢复示例训练与食谱
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#3C1618] bg-[#1A0D0E] px-3 py-2 text-xs font-medium text-[#F87171] hover:border-[#EF4444]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清空所有训练与食谱
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                  setFeedback({ ok: true, text: '已清空所有训练日志与备餐记录。' });
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-3 py-2 text-xs font-bold text-white"
              >
                再次点击确认清空
              </button>
            )}
          </div>
        </div>

        {/* Section 2: Pluggable TTS Configuration */}
        <div className="mt-6 space-y-3 border-t border-[#232A35] pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F3F5F8]">
              英语解剖朗读引擎（可插拔 ttsService）
            </h3>
            <button
              type="button"
              onClick={handleTestTts}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8F542] hover:underline"
            >
              <Volume2 className="h-3.5 w-3.5" />
              测试朗读
            </button>
          </div>

          <div>
            <label className="block text-xs text-[#939EAE]">TTS 服务提供方</label>
            <select
              value={ttsConfig.provider}
              onChange={(e) => patchTts({ provider: e.target.value as TtsProvider })}
              className="mt-1 w-full rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-2 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
            >
              <option value="builtin">内置 Neural 真人语音（推荐 · 免配置离线秒播）</option>
              <option value="azure">Azure Neural TTS（自定义微软语音 Key）</option>
              <option value="edge">Edge TTS 代理接口（自定义 HTTP POST Endpoint）</option>
              <option value="browser">本地浏览器 SpeechSynthesis（机械音备选）</option>
              <option value="none">关闭外部引擎（仍优先播内置 Neural 音频）</option>
            </select>
          </div>

          {ttsConfig.provider === 'azure' && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#1E2530] bg-[#090B0E] p-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#939EAE]">Azure Speech Subscription Key</label>
                <input
                  type="password"
                  value={ttsConfig.azureKey}
                  onChange={(e) => patchTts({ azureKey: e.target.value })}
                  placeholder="仅保存在本地浏览器，不会随 JSON 备份导出"
                  className="mt-1 w-full rounded border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs text-[#F3F5F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#939EAE]">Region（区域）</label>
                <input
                  type="text"
                  value={ttsConfig.azureRegion}
                  onChange={(e) => patchTts({ azureRegion: e.target.value })}
                  placeholder="例如 eastus / japaneast"
                  className="mt-1 w-full rounded border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs text-[#F3F5F8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#939EAE]">Neural Voice 名称</label>
                <input
                  type="text"
                  value={ttsConfig.azureVoice}
                  onChange={(e) => patchTts({ azureVoice: e.target.value })}
                  placeholder="en-US-AndrewMultilingualNeural"
                  className="mt-1 w-full rounded border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs text-[#F3F5F8]"
                />
              </div>
            </div>
          )}

          {ttsConfig.provider === 'edge' && (
            <div className="rounded-lg border border-[#1E2530] bg-[#090B0E] p-3">
              <label className="block text-xs text-[#939EAE]">Edge TTS HTTP POST Endpoint</label>
              <input
                type="url"
                value={ttsConfig.edgeEndpoint}
                onChange={(e) => patchTts({ edgeEndpoint: e.target.value })}
                placeholder="https://your-worker.example.com/tts"
                className="mt-1 w-full rounded border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs text-[#F3F5F8]"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={ttsConfig.allowBrowserFallback}
              onChange={(e) => patchTts({ allowBrowserFallback: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#C8F542]"
            />
            <span>未配置或网络离线时，允许自动回退到浏览器本地 SpeechSynthesis 朗读</span>
          </label>
        </div>
      </div>
    </div>
  );
};
