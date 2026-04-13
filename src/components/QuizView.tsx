import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { generateQuiz } from '../lib/gemini';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  RotateCcw,
  Trophy,
  Timer,
  BrainCircuit
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { View } from '../App';

interface QuizViewProps {
  topicId: string | null;
  onNavigate: (view: View) => void;
}

export default function QuizView({ topicId, onNavigate }: QuizViewProps) {
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<any>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [fillAnswer, setFillAnswer] = useState('');

  useEffect(() => {
    if (topicId) {
      loadOrCreateQuiz(topicId);
    }
  }, [topicId]);

  useEffect(() => {
    if (quiz && !showResults && !isAnswered && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && !isAnswered) {
      handleAnswer('');
    }
  }, [quiz, showResults, isAnswered, timeLeft]);

  const loadOrCreateQuiz = async (id: string) => {
    setLoading(true);
    try {
      // Check if quiz already exists for this topic
      const topicRef = doc(db, 'study_topics', id);
      const topicSnap = await getDoc(topicRef);
      
      if (topicSnap.exists()) {
        const topicData = topicSnap.data();
        const quizData = await generateQuiz(topicData.topic, topicData.notes);
        
        const newQuiz = {
          userId: auth.currentUser?.uid,
          topicId: id,
          topic: topicData.topic,
          questions: quizData,
          createdAt: serverTimestamp(),
        };

        const quizRef = await addDoc(collection(db, 'quizzes'), newQuiz);
        setQuiz({ id: quizRef.id, ...newQuiz });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (answer: string) => {
    if (isAnswered) return;
    
    setSelectedAnswer(answer);
    setIsAnswered(true);
    
    const currentQuestion = quiz.questions[currentQuestionIndex];
    if (answer.toLowerCase() === currentQuestion.answer.toLowerCase()) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
      setTimeLeft(30);
      setFillAnswer('');
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setShowResults(true);
    if (score > quiz.questions.length * 0.7) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    // Save progress
    if (auth.currentUser && topicId) {
      const progressRef = doc(db, 'user_progress', auth.currentUser.uid, 'topics', topicId);
      try {
        const progressSnap = await getDoc(progressRef);
        let scores = [score];
        if (progressSnap.exists()) {
          scores = [...progressSnap.data().quizScores, score];
        }
        
        await setDoc(progressRef, {
          userId: auth.currentUser.uid,
          topic: quiz.topic,
          quizScores: scores,
          averageScore: scores.reduce((a, b) => a + b, 0) / scores.length,
          lastAttempt: serverTimestamp(),
        }, { merge: true });
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg font-medium">Generating your personalized quiz...</p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center space-y-4">
          <BrainCircuit size={48} className="mx-auto text-muted-foreground" />
          <h3 className="text-xl font-bold">No Quiz Selected</h3>
          <p className="text-muted-foreground">Go to Study Assistant and generate content for a topic first.</p>
          <Button onClick={() => onNavigate('assistant')}>Go to Assistant</Button>
        </CardContent>
      </Card>
    );
  }

  if (showResults) {
    const percentage = (score / quiz.questions.length) * 100;
    return (
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="max-w-2xl mx-auto text-center overflow-hidden">
          <div className="h-2 bg-primary" style={{ width: `${percentage}%` }} />
          <CardHeader className="pt-12">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-4">
              <Trophy size={40} />
            </div>
            <CardTitle className="text-3xl">Quiz Completed!</CardTitle>
            <CardDescription>You've mastered {quiz.topic}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl bg-muted/50">
                <p className="text-4xl font-bold">{score}/{quiz.questions.length}</p>
                <p className="text-sm text-muted-foreground">Correct Answers</p>
              </div>
              <div className="p-6 rounded-2xl bg-muted/50">
                <p className="text-4xl font-bold">{Math.round(percentage)}%</p>
                <p className="text-sm text-muted-foreground">Accuracy</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm font-medium">Performance</p>
              <Progress value={percentage} className="h-3" />
            </div>
          </CardContent>
          <CardFooter className="flex gap-3 justify-center pb-12">
            <Button variant="outline" onClick={() => {
              setShowResults(false);
              setCurrentQuestionIndex(0);
              setScore(0);
              setIsAnswered(false);
              setSelectedAnswer(null);
              setTimeLeft(30);
            }}>
              <RotateCcw className="mr-2 h-4 w-4" /> Retake Quiz
            </Button>
            <Button onClick={() => onNavigate('dashboard')}>
              Back to Dashboard
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-xl font-bold">{quiz.topic} Quiz</h3>
          <p className="text-sm text-muted-foreground">Question {currentQuestionIndex + 1} of {quiz.questions.length}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold ${timeLeft < 10 ? 'bg-destructive/10 text-destructive animate-pulse' : 'bg-primary/10 text-primary'}`}>
            <Timer size={16} />
            {timeLeft}s
          </div>
          <Badge variant="secondary">{currentQuestion.difficulty}</Badge>
        </div>
      </div>

      <Progress value={progress} className="h-2" />

      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestionIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-none shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl leading-tight">{currentQuestion.question}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentQuestion.type === 'mcq' ? (
                <div className="grid gap-3">
                  {(currentQuestion.options || []).map((option: string) => {
                    const isCorrect = option === currentQuestion.answer;
                    const isSelected = option === selectedAnswer;
                    
                    let variant: 'outline' | 'default' | 'secondary' = 'outline';
                    if (isAnswered) {
                      if (isCorrect) variant = 'default';
                      else if (isSelected) variant = 'secondary';
                    }

                    return (
                      <Button
                        key={option}
                        variant={variant}
                        className={`h-auto py-4 px-6 justify-start text-left text-base whitespace-normal ${
                          isAnswered && isCorrect ? 'bg-green-500 hover:bg-green-600 border-green-500 text-white' : 
                          isAnswered && isSelected && !isCorrect ? 'bg-red-500 hover:bg-red-600 border-red-500 text-white' : ''
                        }`}
                        onClick={() => handleAnswer(option)}
                        disabled={isAnswered}
                      >
                        <span className="mr-4 font-bold opacity-50">{String.fromCharCode(65 + currentQuestion.options.indexOf(option))}.</span>
                        {option}
                        {isAnswered && isCorrect && <CheckCircle2 className="ml-auto h-5 w-5" />}
                        {isAnswered && isSelected && !isCorrect && <XCircle className="ml-auto h-5 w-5" />}
                      </Button>
                    );
                  })}
                </div>
              ) : currentQuestion.type === 'true_false' ? (
                <div className="grid grid-cols-2 gap-4">
                  {['True', 'False'].map((option) => (
                    <Button
                      key={option}
                      variant={isAnswered && option === currentQuestion.answer ? 'default' : 'outline'}
                      className={`h-24 text-xl ${
                        isAnswered && option === currentQuestion.answer ? 'bg-green-500 hover:bg-green-600 border-green-500' : 
                        isAnswered && option === selectedAnswer && option !== currentQuestion.answer ? 'bg-red-500 hover:bg-red-600 border-red-500' : ''
                      }`}
                      onClick={() => handleAnswer(option)}
                      disabled={isAnswered}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <Input 
                    placeholder="Type your answer here..." 
                    className="h-14 text-lg"
                    value={fillAnswer}
                    onChange={(e) => setFillAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && fillAnswer.trim()) handleAnswer(fillAnswer);
                    }}
                    disabled={isAnswered}
                    autoFocus
                  />
                  <Button 
                    className="w-full h-12" 
                    onClick={() => handleAnswer(fillAnswer)} 
                    disabled={isAnswered || !fillAnswer.trim()}
                  >
                    Submit Answer
                  </Button>
                </div>
              )}
            </CardContent>
            
            <AnimatePresence>
              {isAnswered && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="px-6 pb-6"
                >
                  <div className={`p-4 rounded-xl ${selectedAnswer === currentQuestion.answer ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                    <p className="font-bold mb-1 flex items-center gap-2">
                      {selectedAnswer === currentQuestion.answer ? <CheckCircle2 size={18} className="text-green-500" /> : <XCircle size={18} className="text-red-500" />}
                      {selectedAnswer === currentQuestion.answer ? 'Correct!' : `Incorrect. The answer is: ${currentQuestion.answer}`}
                    </p>
                    <p className="text-sm text-muted-foreground">{currentQuestion.explanation}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <CardFooter className="border-t pt-6">
              <Button 
                className="ml-auto" 
                disabled={!isAnswered} 
                onClick={nextQuestion}
              >
                {currentQuestionIndex === quiz.questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
