import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { StoreState, ModuleProgress, PdfModule, VideoModule } from '../types/learning';

interface StoreContextType extends StoreState {
  initializePdfModules: (modules: PdfModule[]) => void;
  initializeVideoModules: (videos: VideoModule[]) => void;
  togglePdfCompletion: (index: number) => void;
  completePdf: (index: number) => void;
  completeVideo: (index: number) => void;
  getPdfProgress: () => ModuleProgress;
  getVideoProgress: () => ModuleProgress;
  getOverallProgress: () => ModuleProgress;
  updateQuizScore: (score: number) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

interface StoreProviderProps {
  children: ReactNode;
}

const LEARNING_STORAGE_KEY = 'hwmsLearningProgress';

function loadSavedLearningProgress(): {
  pdfCompleted: Record<number, boolean>;
  videoCompleted: Record<number, boolean>;
  quizScore: number;
} {
  try {
    const raw = localStorage.getItem(LEARNING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        pdfCompleted: parsed.pdfCompleted || {},
        videoCompleted: parsed.videoCompleted || {},
        quizScore: typeof parsed.quizScore === 'number' ? parsed.quizScore : 0,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { pdfCompleted: {}, videoCompleted: {}, quizScore: 0 };
}

export const StoreProvider = ({ children }: StoreProviderProps) => {
  const initialProgress = loadSavedLearningProgress();

  const [pdfModules, setPdfModules] = useState<StoreState['pdfModules']>({
    completed: initialProgress.pdfCompleted,
    total: 25,
    modules: []
  });

  const [videoModules, setVideoModules] = useState<StoreState['videoModules']>({
    completed: initialProgress.videoCompleted,
    total: 6,
    videos: []
  });

  const [quizScore, setQuizScore] = useState(initialProgress.quizScore);

  const persistProgress = useCallback(
    (nextPdf: Record<number, boolean>, nextVideo: Record<number, boolean>, nextQuiz: number) => {
      try {
        localStorage.setItem(
          LEARNING_STORAGE_KEY,
          JSON.stringify({ pdfCompleted: nextPdf, videoCompleted: nextVideo, quizScore: nextQuiz })
        );
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  const initializePdfModules = useCallback((modules: PdfModule[]) => {
    setPdfModules(prev => ({
      ...prev,
      modules,
      total: modules.length
    }));
  }, []);

  const initializeVideoModules = useCallback((videos: VideoModule[]) => {
    setVideoModules(prev => ({
      ...prev,
      videos,
      total: videos.length
    }));
  }, []);

  const togglePdfCompletion = useCallback((index: number) => {
    setPdfModules(prev => {
      const updatedCompleted = { ...prev.completed, [index]: !prev.completed[index] };
      persistProgress(updatedCompleted, videoModules.completed, quizScore);
      return {
        ...prev,
        completed: updatedCompleted
      };
    });
  }, [persistProgress, videoModules.completed, quizScore]);

  const completePdf = useCallback((index: number) => {
    setPdfModules(prev => {
      if (prev.completed[index]) return prev;
      const updatedCompleted = { ...prev.completed, [index]: true };
      persistProgress(updatedCompleted, videoModules.completed, quizScore);
      return {
        ...prev,
        completed: updatedCompleted
      };
    });
  }, [persistProgress, videoModules.completed, quizScore]);

  const completeVideo = useCallback((index: number) => {
    setVideoModules(prev => {
      const updatedCompleted = { ...prev.completed, [index]: true };
      persistProgress(pdfModules.completed, updatedCompleted, quizScore);
      return {
        ...prev,
        completed: updatedCompleted
      };
    });
  }, [persistProgress, pdfModules.completed, quizScore]);

  const getPdfProgress = useCallback((): ModuleProgress => {
    const completedCount = Object.values(pdfModules.completed).filter(Boolean).length;
    return {
      completed: completedCount,
      total: pdfModules.total,
      percentage: Math.round((completedCount / pdfModules.total) * 100) || 0
    };
  }, [pdfModules]);

  const getVideoProgress = useCallback((): ModuleProgress => {
    const completedCount = Object.values(videoModules.completed).filter(Boolean).length;
    return {
      completed: completedCount,
      total: videoModules.total,
      percentage: Math.round((completedCount / videoModules.total) * 100) || 0
    };
  }, [videoModules]);

  const getOverallProgress = useCallback((): ModuleProgress => {
    const pdfProgress = getPdfProgress();
    const videoProgress = getVideoProgress();
    
    const totalCompleted = pdfProgress.completed + videoProgress.completed;
    const totalModules = pdfProgress.total + videoProgress.total;
    
    return {
      completed: totalCompleted,
      total: totalModules,
      percentage: Math.round((totalCompleted / totalModules) * 100) || 0
    };
  }, [getPdfProgress, getVideoProgress]);

  const updateQuizScore = useCallback((score: number) => {
    setQuizScore(score);
    persistProgress(pdfModules.completed, videoModules.completed, score);
  }, [persistProgress, pdfModules.completed, videoModules.completed]);

  const value: StoreContextType = {
    pdfModules,
    videoModules,
    quizScore,
    initializePdfModules,
    initializeVideoModules,
    togglePdfCompletion,
    completePdf,
    completeVideo,
    getPdfProgress,
    getVideoProgress,
    getOverallProgress,
    updateQuizScore,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}; 