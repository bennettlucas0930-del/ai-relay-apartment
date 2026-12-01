import { useEffect, useState } from 'react';
import { AffectionToast } from './components/AffectionToast';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { BacklogModal } from './components/BacklogModal';
import { CgGalleryModal } from './components/CgGalleryModal';
import { CharacterCodexModal } from './components/CharacterCodexModal';
import { ChoiceOverlay } from './components/ChoiceOverlay';
import { DialogueBox } from './components/DialogueBox';
import { EndingCard } from './components/EndingCard';
import { EndingGalleryModal } from './components/EndingGalleryModal';
import { FlowchartModal } from './components/FlowchartModal';
import { FreeActionHub } from './components/FreeActionHub';
import { GamepadHelpModal } from './components/GamepadHelpModal';
import { PhoneChatModal } from './components/PhoneChatModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { Stage } from './components/Stage';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { BACKGROUNDS } from './data/backgrounds';
import { ENDINGS } from './data/endings';
import { VOICE_MANIFEST } from './data/voiceManifest';
import { audioManager } from './engine/audioManager';
import { useGamepadNavigation } from './hooks/useGamepadNavigation';
import { useGameStore } from './store/useGameStore';

export function App() {
  const {
    view,
    gameState,
    historyLog,
    saveSlots,
    quickSaveSlot,
    unlockedEndings,
    unlockedCgs,
    unlockedScenes,
    knownReadNodeKeys,
    autoPlay,
    skipMode,
    textSpeedMs,
    audioSettings,
    lastInterceptReason,
    toasts,
    getCurrentNode,
    isCurrentNodeRead,
    setView,
    startNewGame,
    clearAllPlayRecords,
    notifyGamepadConnected,
    advance,
    selectChoice,
    selectHubOption,
    jumpToScene,
    saveToSlot,
    loadFromSlot,
    quickSave,
    quickLoad,
    deleteSlot,
    markMessageRead,
    markAllMessagesRead,
    dismissToast,
    toggleAuto,
    toggleSkip,
    stopSkip,
    updateAudioSettings,
  } = useGameStore();

  const [codexOpen, setCodexOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [cgGalleryOpen, setCgGalleryOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [flowchartOpen, setFlowchartOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [gamepadHelpOpen, setGamepadHelpOpen] = useState(false);
  const [saveLoadMode, setSaveLoadMode] = useState<'save' | 'load' | null>(null);
  const [uiHidden, setUiHidden] = useState(false);

  const anyModalOpen =
    codexOpen ||
    logOpen ||
    galleryOpen ||
    cgGalleryOpen ||
    phoneOpen ||
    flowchartOpen ||
    audioOpen ||
    gamepadHelpOpen ||
    saveLoadMode !== null;

  const currentNode = getCurrentNode();
  const isReadingNode =
    currentNode.type === 'dialogue' ||
    currentNode.type === 'narration' ||
    currentNode.type === 'thinking';

  const closeAllModals = () => {
    setCodexOpen(false);
    setLogOpen(false);
    setGalleryOpen(false);
    setCgGalleryOpen(false);
    setPhoneOpen(false);
    setFlowchartOpen(false);
    setAudioOpen(false);
    setGamepadHelpOpen(false);
    setSaveLoadMode(null);
  };

  const { connectedPadName, gamepadBrand } = useGamepadNavigation({
    view,
    anyModalOpen,
    uiHidden,
    isReadingNode,
    onRestoreUi: () => setUiHidden(false),
    onToggleHideUi: () => setUiHidden((prev) => !prev),
    onAdvanceDialogue: () => {
      audioManager.playSfx('click');
      advance();
    },
    onCloseTopModal: closeAllModals,
    onToggleLog: () => {
      if (logOpen) {
        setLogOpen(false);
      } else if (!anyModalOpen) {
        setLogOpen(true);
      }
    },
    onToggleAuto: toggleAuto,
    onToggleSkip: toggleSkip,
    onReplayVoice: () => audioManager.replayVoice(),
    onQuickSave: () => {
      audioManager.playSfx('chime');
      quickSave();
    },
    onTogglePhone: () => {
      if (phoneOpen) {
        setPhoneOpen(false);
      } else if (!anyModalOpen) {
        setPhoneOpen(true);
      }
    },
    onToggleFlowchart: () => {
      if (flowchartOpen) {
        setFlowchartOpen(false);
      } else if (!anyModalOpen) {
        setFlowchartOpen(true);
      }
    },
    onPadConnected: notifyGamepadConnected,
  });
  const nodeKey = `${gameState.currentSceneId}:${currentNode.id}`;
  const voiceUrl =
    currentNode.type === 'dialogue' || currentNode.type === 'thinking'
      ? VOICE_MANIFEST[nodeKey]
      : undefined;
  const isNodeRead = isCurrentNodeRead();

  useEffect(() => {
    audioManager.setSettings(audioSettings);
  }, [audioSettings]);

  // 当进入选择/Hub/结局/返回标题时自动退出纯享隐藏模式
  useEffect(() => {
    if (
      view === 'title' ||
      currentNode.type === 'choice' ||
      currentNode.type === 'hub' ||
      currentNode.type === 'ending'
    ) {
      setUiHidden(false);
    }
  }, [view, currentNode.type]);

  // 场景、bgmOverride 与结局自动切换本地 BGM
  useEffect(() => {
    if (view === 'title') {
      audioManager.playBgm('daily_apartment');
      audioManager.stopVoice();
      return;
    }
    if (gameState.activeBgmOverride) {
      audioManager.playBgm(gameState.activeBgmOverride);
      return;
    }
    if (currentNode.type === 'ending') {
      audioManager.playBgm(currentNode.category === 'bad' ? 'risk_alarm' : 'sweet_ending');
      return;
    }
    const bgBgm = BACKGROUNDS[gameState.backgroundId]?.bgmId ?? 'daily_apartment';
    audioManager.playBgm(bgBgm);
  }, [view, gameState.backgroundId, gameState.activeBgmOverride, currentNode.type, currentNode]);

  // 离线预生成语音与节点音效自动播放
  useEffect(() => {
    if (view !== 'game') {
      audioManager.stopVoice();
      return;
    }
    if (currentNode.type === 'dialogue' || currentNode.type === 'thinking') {
      audioManager.playVoice(voiceUrl);
    } else {
      audioManager.stopVoice();
    }
    if (currentNode.sfx) {
      audioManager.playSfx(currentNode.sfx);
    } else if (currentNode.type === 'ending' && currentNode.category === 'bad') {
      audioManager.playSfx('alert');
    }
  }, [view, gameState.currentSceneId, currentNode, voiceUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (uiHidden) {
          setUiHidden(false);
          return;
        }
        setCodexOpen(false);
        setLogOpen(false);
        setGalleryOpen(false);
        setCgGalleryOpen(false);
        setPhoneOpen(false);
        setFlowchartOpen(false);
        setAudioOpen(false);
        setSaveLoadMode(null);
        return;
      }
      if (view !== 'game' || anyModalOpen) return;

      if (e.key === 'h' || e.key === 'H') {
        if (
          currentNode.type === 'dialogue' ||
          currentNode.type === 'narration' ||
          currentNode.type === 'thinking'
        ) {
          e.preventDefault();
          setUiHidden((prev) => !prev);
          return;
        }
      }

      if (uiHidden) return;

      if (e.key === ' ' || e.key === 'Enter') {
        if (
          currentNode.type === 'dialogue' ||
          currentNode.type === 'narration' ||
          currentNode.type === 'thinking'
        ) {
          e.preventDefault();
          audioManager.playSfx('click');
          advance();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, anyModalOpen, uiHidden, currentNode.type, advance]);

  const activeSpeaker =
    currentNode.type === 'dialogue' || currentNode.type === 'thinking'
      ? currentNode.speaker
      : undefined;
  const speakerExpression =
    currentNode.type === 'dialogue' || currentNode.type === 'thinking'
      ? currentNode.expression
      : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950 text-slate-100">
      {view === 'title' ? (
        <TitleScreen
          hasAnySave={Object.keys(saveSlots).length > 0 || Boolean(quickSaveSlot)}
          hasAnyRecord={
            Object.keys(saveSlots).length > 0 ||
            Boolean(quickSaveSlot) ||
            unlockedEndings.length > 0 ||
            unlockedCgs.length > 0 ||
            unlockedScenes.length > 1 ||
            knownReadNodeKeys.length > 0 ||
            historyLog.length > 0
          }
          unlockedCount={unlockedEndings.length}
          unlockedCgsCount={unlockedCgs.length}
          connectedPadName={connectedPadName}
          gamepadBrand={gamepadBrand}
          onStartNew={() => {
            audioManager.playSfx('choice');
            startNewGame();
          }}
          onOpenLoad={() => setSaveLoadMode('load')}
          onOpenCgGallery={() => setCgGalleryOpen(true)}
          onOpenFlowchart={() => setFlowchartOpen(true)}
          onOpenGallery={() => setGalleryOpen(true)}
          onOpenAudio={() => setAudioOpen(true)}
          onOpenGamepadHelp={() => setGamepadHelpOpen(true)}
          onClearAllRecords={() => {
            audioManager.stopVoice();
            audioManager.playSfx('choice');
            clearAllPlayRecords();
          }}
        />
      ) : (
        <div
          className="relative h-full w-full"
          onContextMenu={(e) => {
            if (
              !anyModalOpen &&
              (currentNode.type === 'dialogue' ||
                currentNode.type === 'narration' ||
                currentNode.type === 'thinking')
            ) {
              e.preventDefault();
              setUiHidden((prev) => !prev);
            }
          }}
        >
          {!uiHidden && (
            <TopHud
              gameState={gameState}
              unlockedEndingsCount={unlockedEndings.length}
              totalEndings={ENDINGS.length}
              unlockedCgsCount={unlockedCgs.length}
              connectedPadName={connectedPadName}
              gamepadBrand={gamepadBrand}
              onOpenCodex={() => setCodexOpen(true)}
              onOpenPhone={() => setPhoneOpen(true)}
              onOpenCgGallery={() => setCgGalleryOpen(true)}
              onOpenFlowchart={() => setFlowchartOpen(true)}
              onOpenGallery={() => setGalleryOpen(true)}
              onOpenAudio={() => setAudioOpen(true)}
              onOpenGamepadHelp={() => setGamepadHelpOpen(true)}
              onReturnTitle={() => setView('title')}
            />
          )}

          <Stage
            backgroundId={gameState.backgroundId}
            actors={gameState.stageActors}
            activeSpeaker={activeSpeaker}
            speakerExpression={speakerExpression}
            hasThinking={currentNode.type === 'thinking'}
            gameState={gameState}
            activeCgId={gameState.activeCgId}
            cgTransition={currentNode.cgTransition ?? 'fade'}
            uiHidden={uiHidden}
            gamepadBrand={gamepadBrand}
            onRestoreUi={() => setUiHidden(false)}
          />

          {!uiHidden && <AffectionToast toasts={toasts} onDismiss={dismissToast} />}

          {!uiHidden &&
            (currentNode.type === 'narration' ||
              currentNode.type === 'dialogue' ||
              currentNode.type === 'thinking') && (
              <DialogueBox
                nodeKey={nodeKey}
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
                isNodeRead={isNodeRead}
                hasVoice={Boolean(voiceUrl)}
                hasQuickSave={Boolean(quickSaveSlot)}
                gamepadBrand={gamepadBrand}
                onToggleAuto={toggleAuto}
                onToggleSkip={toggleSkip}
                onStopSkip={stopSkip}
                onReplayVoice={() => audioManager.replayVoice()}
                onToggleHideUi={() => setUiHidden((prev) => !prev)}
                onQuickSave={() => {
                  audioManager.playSfx('chime');
                  quickSave();
                }}
                onQuickLoad={() => {
                  audioManager.playSfx('choice');
                  quickLoad();
                }}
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
              gamepadBrand={gamepadBrand}
              onSelect={(optId) => {
                audioManager.playSfx('choice');
                selectChoice(optId);
              }}
            />
          )}

          {currentNode.type === 'hub' && (
            <FreeActionHub
              title={currentNode.title}
              prompt={currentNode.prompt}
              remainingActions={currentNode.remainingActions}
              options={currentNode.options}
              gameState={gameState}
              gamepadBrand={gamepadBrand}
              onSelect={(optId) => {
                audioManager.playSfx('heart');
                selectHubOption(optId);
              }}
            />
          )}

          {currentNode.type === 'ending' && (
            <EndingCard
              node={currentNode}
              interceptReason={lastInterceptReason}
              gamepadBrand={gamepadBrand}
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
      <PhoneChatModal
        open={phoneOpen}
        messages={gameState.messages ?? []}
        onMarkRead={markMessageRead}
        onMarkAllRead={markAllMessagesRead}
        onClose={() => setPhoneOpen(false)}
      />
      <CgGalleryModal
        open={cgGalleryOpen}
        unlockedCgs={unlockedCgs}
        gamepadBrand={gamepadBrand}
        onClose={() => setCgGalleryOpen(false)}
      />
      <FlowchartModal
        open={flowchartOpen}
        currentSceneId={gameState.currentSceneId}
        unlockedScenes={unlockedScenes}
        onJumpToScene={(sceneId) => {
          audioManager.playSfx('choice');
          jumpToScene(sceneId);
        }}
        onClose={() => setFlowchartOpen(false)}
      />
      <BacklogModal
        open={logOpen}
        historyLog={historyLog}
        onClose={() => setLogOpen(false)}
      />
      <SaveLoadModal
        mode={saveLoadMode}
        saveSlots={saveSlots}
        quickSaveSlot={quickSaveSlot}
        onSave={saveToSlot}
        onLoad={loadFromSlot}
        onQuickLoad={quickLoad}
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
      <GamepadHelpModal
        open={gamepadHelpOpen}
        connectedPadName={connectedPadName}
        gamepadBrand={gamepadBrand}
        onClose={() => setGamepadHelpOpen(false)}
      />
    </div>
  );
}

export default App;
