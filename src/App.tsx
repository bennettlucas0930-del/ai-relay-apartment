import { useEffect, useState } from 'react';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { BacklogModal } from './components/BacklogModal';
import { CharacterCodexModal } from './components/CharacterCodexModal';
import { ChoiceOverlay } from './components/ChoiceOverlay';
import { DialogueBox } from './components/DialogueBox';
import { EndingCard } from './components/EndingCard';
import { EndingGalleryModal } from './components/EndingGalleryModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { Stage } from './components/Stage';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { BACKGROUNDS } from './data/backgrounds';
import { ENDINGS } from './data/endings';
import { VOICE_MANIFEST } from './data/voiceManifest';
import { audioManager } from './engine/audioManager';
import { useGameStore } from './store/useGameStore';

export function App() {
  const {
    view,
    gameState,
    historyLog,
    saveSlots,
    unlockedEndings,
    autoPlay,
    skipMode,
    textSpeedMs,
    audioSettings,
    lastInterceptReason,
    getCurrentNode,
    setView,
    startNewGame,
    advance,
    selectChoice,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
    toggleAuto,
    toggleSkip,
    updateAudioSettings,
  } = useGameStore();

  const [codexOpen, setCodexOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [saveLoadMode, setSaveLoadMode] = useState<'save' | 'load' | null>(null);

  const anyModalOpen = codexOpen || logOpen || galleryOpen || audioOpen || saveLoadMode !== null;
  const currentNode = getCurrentNode();

  useEffect(() => {
    audioManager.setSettings(audioSettings);
  }, [audioSettings]);

  // 场景与结局自动切换本地 BGM
  useEffect(() => {
    if (view === 'title') {
      audioManager.playBgm('daily_apartment');
      audioManager.stopVoice();
      return;
    }
    if (currentNode.type === 'ending') {
      audioManager.playBgm(currentNode.category === 'bad' ? 'risk_alarm' : 'sweet_ending');
      return;
    }
    const bgBgm = BACKGROUNDS[gameState.backgroundId]?.bgmId ?? 'daily_apartment';
    audioManager.playBgm(bgBgm);
  }, [view, gameState.backgroundId, currentNode.type, currentNode]);

  // 离线预生成语音自动播放（切换下一句自动切音）
  useEffect(() => {
    if (view !== 'game') {
      audioManager.stopVoice();
      return;
    }
    if (currentNode.type === 'dialogue' || currentNode.type === 'thinking') {
      const key = `${gameState.currentSceneId}:${currentNode.id}`;
      audioManager.playVoice(VOICE_MANIFEST[key]);
    } else {
      audioManager.stopVoice();
    }
    if (currentNode.type === 'ending' && currentNode.category === 'bad') {
      audioManager.playSfx('alert');
    }
  }, [view, gameState.currentSceneId, currentNode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCodexOpen(false);
        setLogOpen(false);
        setGalleryOpen(false);
        setAudioOpen(false);
        setSaveLoadMode(null);
        return;
      }
      if (view !== 'game' || anyModalOpen) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (currentNode.type === 'dialogue' || currentNode.type === 'narration' || currentNode.type === 'thinking') {
          e.preventDefault();
          audioManager.playSfx('click');
          advance();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, anyModalOpen, currentNode.type, advance]);

  const activeSpeaker =
    currentNode.type === 'dialogue' || currentNode.type === 'thinking'
      ? currentNode.speaker
      : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950 text-slate-100">
      {view === 'title' ? (
        <TitleScreen
          hasAnySave={Object.keys(saveSlots).length > 0}
          unlockedCount={unlockedEndings.length}
          onStartNew={() => {
            audioManager.playSfx('choice');
            startNewGame();
          }}
          onOpenLoad={() => setSaveLoadMode('load')}
          onOpenGallery={() => setGalleryOpen(true)}
          onOpenAudio={() => setAudioOpen(true)}
        />
      ) : (
        <div className="relative h-full w-full">
          <TopHud
            gameState={gameState}
            unlockedCount={unlockedEndings.length}
            totalEndings={ENDINGS.length}
            onOpenCodex={() => setCodexOpen(true)}
            onOpenGallery={() => setGalleryOpen(true)}
            onOpenAudio={() => setAudioOpen(true)}
            onReturnTitle={() => setView('title')}
          />

          <Stage
            backgroundId={gameState.backgroundId}
            actors={gameState.stageActors}
            activeSpeaker={activeSpeaker}
            hasThinking={currentNode.type === 'thinking'}
            gameState={gameState}
          />

          {(currentNode.type === 'narration' ||
            currentNode.type === 'dialogue' ||
            currentNode.type === 'thinking') && (
            <DialogueBox
              nodeKey={`${gameState.currentSceneId}:${currentNode.id}`}
              speaker={currentNode.type === 'narration' ? 'narrator' : currentNode.speaker}
              text={currentNode.type === 'thinking' ? currentNode.replyText : currentNode.text}
              thinking={
                currentNode.type === 'thinking'
                  ? { durationSec: currentNode.durationSec, thought: currentNode.thought }
                  : undefined
              }
              textSpeedMs={textSpeedMs}
              autoPlay={autoPlay}
              skipMode={skipMode}
              onToggleAuto={toggleAuto}
              onToggleSkip={toggleSkip}
              onOpenLog={() => setLogOpen(true)}
              onOpenSave={() => setSaveLoadMode('save')}
              onOpenLoad={() => setSaveLoadMode('load')}
              onAdvance={() => {
                audioManager.playSfx('click');
                advance();
              }}
            />
          )}

          {currentNode.type === 'choice' && (
            <ChoiceOverlay
              prompt={currentNode.prompt}
              options={currentNode.options}
              gameState={gameState}
              onSelect={(optId) => {
                audioManager.playSfx('choice');
                selectChoice(optId);
              }}
            />
          )}

          {currentNode.type === 'ending' && (
            <EndingCard
              node={currentNode}
              interceptReason={lastInterceptReason}
              onRestart={() => {
                audioManager.playSfx('choice');
                startNewGame();
              }}
              onOpenGallery={() => setGalleryOpen(true)}
              onOpenLoad={() => setSaveLoadMode('load')}
            />
          )}
        </div>
      )}

      <CharacterCodexModal
        open={codexOpen}
        gameState={gameState}
        onClose={() => setCodexOpen(false)}
      />
      <BacklogModal
        open={logOpen}
        historyLog={historyLog}
        onClose={() => setLogOpen(false)}
      />
      <SaveLoadModal
        mode={saveLoadMode}
        saveSlots={saveSlots}
        onSave={saveToSlot}
        onLoad={loadFromSlot}
        onDelete={deleteSlot}
        onClose={() => setSaveLoadMode(null)}
      />
      <EndingGalleryModal
        open={galleryOpen}
        unlockedEndings={unlockedEndings}
        onClose={() => setGalleryOpen(false)}
      />
      <AudioSettingsModal
        open={audioOpen}
        settings={audioSettings}
        onChange={updateAudioSettings}
        onClose={() => setAudioOpen(false)}
      />
    </div>
  );
}

export default App;
