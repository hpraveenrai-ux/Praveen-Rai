import { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import StudyAssistant from './components/StudyAssistant';
import QuizView from './components/QuizView';
import FlashcardView from './components/FlashcardView';
import MindMapView from './components/MindMapView';
import ProgressTracker from './components/ProgressTracker';
import StudyPlanner from './components/StudyPlanner';
import Layout from './components/Layout';
import { Loader2 } from 'lucide-react';
import { Toaster } from './components/ui/sonner';

export type View = 'dashboard' | 'assistant' | 'quiz' | 'flashcards' | 'mindmap' | 'progress' | 'planner';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user doc exists
        const userRef = doc(db, 'users', user.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            await setDoc(userRef, {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName,
              photoURL: user.photoURL,
              createdAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentView} onSelectTopic={setSelectedTopicId} />;
      case 'assistant':
        return <StudyAssistant topicId={selectedTopicId} onNavigate={setCurrentView} />;
      case 'quiz':
        return <QuizView topicId={selectedTopicId} onNavigate={setCurrentView} />;
      case 'flashcards':
        return <FlashcardView topicId={selectedTopicId} onNavigate={setCurrentView} />;
      case 'mindmap':
        return <MindMapView topicId={selectedTopicId} onNavigate={setCurrentView} />;
      case 'progress':
        return <ProgressTracker />;
      case 'planner':
        return <StudyPlanner />;
      default:
        return <Dashboard onNavigate={setCurrentView} onSelectTopic={setSelectedTopicId} />;
    }
  };

  return (
    <Layout currentView={currentView} onNavigate={setCurrentView} user={user}>
      {renderView()}
      <Toaster position="top-right" />
    </Layout>
  );
}
