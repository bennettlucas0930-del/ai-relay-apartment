import { useEffect, useState } from 'react';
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
import { ENDINGS } from './data/endings';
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
  } = useGameStore();

  const [codexOpen, setCodexOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [saveLoadMode, setSaveLoadMode] = useState<'save' | 'load' | null>(null);

  const anyModalOpen = codexOpen || logOpen || galleryOpen || saveLoadMode !== null;
  const currentNode = getCurrentNode();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCodexOpen(false);
        setLogOpen(false);
        setGalleryOpen(false);
        setSaveLoadMode(null);
        return;
      }
      if (view !== 'game' || anyModalOpen) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (currentNode.type === 'dialogue' || currentNode.type === 'narration' || currentNode.type === 'thinking') {
          e.preventDefault();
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
          onStartNew={startNewGame}
          onOpenLoad={() => setSaveLoadMode('load')}
          onOpenGallery={() => setGalleryOpen(true)}
        />
      ) : (
        <div className="relative h-full w-full">
          <TopHud
            gameState={gameState}
            unlockedCount={unlockedEndings.length}
            totalEndings={ENDINGS.length}
            onOpenCodex={() => setCodexOpen(true)}
            onOpenGallery={() => setGalleryOpen(true)}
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
              onAdvance={advance}
            />
          )}

          {currentNode.type === 'choice' && (
            <ChoiceOverlay
              prompt={currentNode.prompt}
              options={currentNode.options}
              gameState={gameState}
              onSelect={selectChoice}
            />
          )}

          {currentNode.type === 'ending' && (
            <EndingCard
              node={currentNode}
              interceptReason={lastInterceptReason}
              onRestart={startNewGame}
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
    </div>
  );
}

export default App;
