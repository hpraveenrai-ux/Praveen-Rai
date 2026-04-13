import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateFlashcards } from '../lib/gemini';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { 
  Loader2, 
  ChevronLeft, 
  ChevronRight, 
  RotateCw,
  BookOpen,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { View } from '../App';

interface FlashcardViewProps {
  topicId: string | null;
  onNavigate: (view: View) => void;
}

export default function FlashcardView({ topicId, onNavigate }: FlashcardViewProps) {
  const [loading, setLoading] = useState(false);
  const [flashcards, setFlashcards] = useState<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredCount, setMasteredCount] = useState(0);

  useEffect(() => {
    if (topicId) {
      loadOrCreateFlashcards(topicId);
    }
  }, [topicId]);

  const loadOrCreateFlashcards = async (id: string) => {
    setLoading(true);
    try {
      const topicRef = doc(db, 'study_topics', id);
      const topicSnap = await getDoc(topicRef);
      
      if (topicSnap.exists()) {
        const topicData = topicSnap.data();
        const cardsData = await generateFlashcards(topicData.topic, topicData.notes);
        
        const newSet = {
          userId: auth.currentUser?.uid,
          topicId: id,
          topic: topicData.topic,
          cards: cardsData,
          createdAt: serverTimestamp(),
        };

        const setRef = await addDoc(collection(db, 'flashcard_sets'), newSet);
        setFlashcards({ id: setRef.id, ...newSet });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const nextCard = () => {
    if (currentIndex < flashcards.cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
    }
  };

  const prevCard = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setIsFlipped(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg font-medium">Preparing your flashcards...</p>
      </div>
    );
  }

  if (!flashcards) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center space-y-4">
          <BookOpen size={48} className="mx-auto text-muted-foreground" />
          <h3 className="text-xl font-bold">No Flashcards Selected</h3>
          <p className="text-muted-foreground">Go to Study Assistant and generate content for a topic first.</p>
          <Button onClick={() => onNavigate('assistant')}>Go to Assistant</Button>
        </CardContent>
      </Card>
    );
  }

  const currentCard = flashcards.cards[currentIndex];
  const progress = ((currentIndex + 1) / flashcards.cards.length) * 100;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold">{flashcards.topic}</h3>
          <p className="text-sm text-muted-foreground">Card {currentIndex + 1} of {flashcards.cards.length}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-primary">{masteredCount} Mastered</p>
          <div className="w-32 h-2 bg-muted rounded-full mt-1 overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div className="relative h-[300px] sm:h-[400px] perspective-1000">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="w-full h-full cursor-pointer"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
              className="w-full h-full relative preserve-3d"
            >
              {/* Front */}
              <Card className="absolute inset-0 backface-hidden flex items-center justify-center p-6 sm:p-12 text-center shadow-xl border-2 border-primary/10">
                <CardContent className="p-0">
                  <p className="text-xl sm:text-2xl font-medium leading-relaxed">{currentCard.front}</p>
                  <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 flex justify-center text-muted-foreground text-xs sm:text-sm gap-2">
                    <RotateCw size={14} /> Click to flip
                  </div>
                </CardContent>
              </Card>

              {/* Back */}
              <Card className="absolute inset-0 backface-hidden flex items-center justify-center p-6 sm:p-12 text-center shadow-xl border-2 border-secondary/10 bg-secondary/5 [transform:rotateY(180deg)]">
                <CardContent className="p-0">
                  <p className="text-lg sm:text-xl leading-relaxed">{currentCard.back}</p>
                  <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 flex justify-center text-muted-foreground text-xs sm:text-sm gap-2">
                    <RotateCw size={14} /> Click to flip
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex w-full sm:w-auto justify-between sm:justify-start gap-4 order-2 sm:order-1">
          <Button variant="outline" size="lg" className="flex-1 sm:flex-none" onClick={prevCard} disabled={currentIndex === 0}>
            <ChevronLeft className="mr-2" /> Prev
          </Button>
          <Button variant="outline" size="lg" className="flex-1 sm:flex-none" onClick={nextCard} disabled={currentIndex === flashcards.cards.length - 1}>
            Next <ChevronRight className="ml-2" />
          </Button>
        </div>
        
        <div className="flex gap-4 order-1 sm:order-2">
          <Button variant="outline" className="h-14 w-14 rounded-full p-0 text-destructive hover:bg-destructive/10" onClick={() => nextCard()}>
            <XCircle size={28} />
          </Button>
          <Button variant="outline" className="h-14 w-14 rounded-full p-0 text-green-500 hover:bg-green-500/10" onClick={() => {
            setMasteredCount(prev => prev + 1);
            nextCard();
          }}>
            <CheckCircle2 size={28} />
          </Button>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
      `}</style>
    </div>
  );
}
