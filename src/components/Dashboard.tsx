import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { View } from '../App';
import { 
  BookOpen, 
  BrainCircuit, 
  History, 
  Plus, 
  ArrowRight,
  Star,
  Clock,
  LayoutList,
  Trophy,
  Target,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';

interface DashboardProps {
  onNavigate: (view: View) => void;
  onSelectTopic: (id: string | null) => void;
}

export default function Dashboard({ onNavigate, onSelectTopic }: DashboardProps) {
  const [recentTopics, setRecentTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'study_topics'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const topics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentTopics(topics);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'study_topics');
    });

    return () => unsubscribe();
  }, []);

  const quickActions = [
    { title: 'New Topic', description: 'Generate study notes for any topic', icon: Plus, view: 'assistant', color: 'bg-blue-500' },
    { title: 'Study Planner', description: 'Schedule your study sessions', icon: LayoutList, view: 'planner', color: 'bg-green-500' },
    { title: 'Take a Quiz', description: 'Test your knowledge with AI quizzes', icon: BrainCircuit, view: 'quiz', color: 'bg-purple-500' },
  ];

  return (
    <div className="space-y-10 pb-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-primary to-blue-600">
            Welcome back, {auth.currentUser?.displayName?.split(' ')[0] || 'Scholar'}!
          </h2>
          <p className="text-lg text-muted-foreground">Your learning journey is looking great today.</p>
        </div>
        <div className="flex items-center gap-2 bg-primary/5 px-4 py-2 rounded-2xl border border-primary/10">
          <Zap className="text-amber-500 fill-amber-500" size={20} />
          <span className="font-bold text-primary">7 Day Streak</span>
        </div>
      </header>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-4">
        <Card className="lg:col-span-3 overflow-hidden border-none shadow-xl bg-linear-to-br from-primary/10 via-background to-background relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 blur-3xl" />
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="text-primary" size={24} />
              Weekly Study Goal
            </CardTitle>
            <CardDescription>You've completed 65% of your target this week</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span>13 / 20 hours</span>
                <span className="text-primary">65%</span>
              </div>
              <Progress value={65} className="h-3" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Topics', value: '12', icon: BookOpen },
                { label: 'Quizzes', value: '8', icon: BrainCircuit },
                { label: 'Flashcards', value: '124', icon: Zap },
                { label: 'Mastery', value: '78%', icon: Trophy },
              ].map((stat) => (
                <div key={stat.label} className="bg-background/50 p-3 rounded-xl border border-primary/5">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">{stat.label}</p>
                  <div className="flex items-center gap-2">
                    <stat.icon size={14} className="text-primary" />
                    <span className="text-xl font-bold">{stat.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-primary text-primary-foreground overflow-hidden relative">
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full -ml-16 -mb-16 blur-2xl" />
          <CardHeader>
            <CardTitle>AI Tutor Tip</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed opacity-90 italic">
              "Spaced repetition is key. Try reviewing your 'Photosynthesis' flashcards today for better retention."
            </p>
            <Button variant="secondary" className="w-full bg-white text-primary hover:bg-white/90" onClick={() => onNavigate('flashcards')}>
              Review Now
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {quickActions.map((action, i) => (
          <motion.div
            key={action.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card 
              className="cursor-pointer hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden border-none shadow-lg"
              onClick={() => {
                onSelectTopic(null);
                onNavigate(action.view as View);
              }}
            >
              <div className={`absolute top-0 right-0 w-32 h-32 -mr-12 -mt-12 rounded-full opacity-10 transition-transform group-hover:scale-110 ${action.color}`} />
              <CardHeader>
                <div className={`w-12 h-12 rounded-2xl ${action.color} flex items-center justify-center text-white mb-4 shadow-lg`}>
                  <action.icon size={24} />
                </div>
                <CardTitle className="text-xl">{action.title}</CardTitle>
                <CardDescription className="text-sm leading-relaxed">{action.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm font-semibold text-primary group-hover:gap-3 transition-all">
                  Get Started <ArrowRight className="ml-2 h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-8 grid-cols-1 lg:grid-cols-2">
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold flex items-center gap-2">
              <History size={24} className="text-primary" />
              Recent Activity
            </h3>
            <Button variant="ghost" size="sm" className="text-primary" onClick={() => onNavigate('assistant')}>View All</Button>
          </div>
          
          <div className="space-y-4">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />
              ))
            ) : recentTopics.length > 0 ? (
              <AnimatePresence>
                {recentTopics.map((topic, i) => (
                  <motion.div
                    key={topic.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card 
                      className="cursor-pointer hover:bg-accent/50 transition-all border-none shadow-sm hover:shadow-md"
                      onClick={() => {
                        onSelectTopic(topic.id);
                        onNavigate('assistant');
                      }}
                    >
                      <CardContent className="p-5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="bg-primary/10 p-3 rounded-xl text-primary">
                            <BookOpen size={24} />
                          </div>
                          <div>
                            <p className="font-bold text-lg">{topic.topic}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock size={12} />
                                {new Date(topic.createdAt?.toDate()).toLocaleDateString()}
                              </p>
                              <Badge variant="secondary" className="text-[10px] py-0 px-2">Notes Ready</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="bg-muted p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                          <ArrowRight size={16} className="text-muted-foreground" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <Card className="border-dashed border-2 bg-muted/20">
                <CardContent className="p-12 text-center space-y-4">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                    <Plus size={32} className="text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-xl">No topics yet</p>
                    <p className="text-muted-foreground">Start your learning journey by creating your first topic.</p>
                  </div>
                  <Button onClick={() => onNavigate('assistant')} className="rounded-full px-8">Create First Topic</Button>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Star size={24} className="text-amber-500 fill-amber-500" />
            Recommended Path
          </h3>
          <Card className="border-none shadow-xl bg-linear-to-br from-background to-muted/30 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-primary to-blue-600" />
            <CardHeader>
              <CardTitle className="text-xl">Personalized for You</CardTitle>
              <CardDescription>Based on your interest in Science and Technology</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap gap-2">
                {['Quantum Physics', 'Organic Chemistry', 'World War II', 'Python Basics', 'SAP MM', 'Algebra'].map(tag => (
                  <Button key={tag} variant="outline" size="sm" className="rounded-full hover:bg-primary hover:text-white transition-colors" onClick={() => {
                    onSelectTopic(null);
                    onNavigate('assistant');
                  }}>
                    {tag}
                  </Button>
                ))}
              </div>
              <div className="p-5 rounded-2xl bg-primary/5 border border-primary/10 flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary">
                  <Zap size={24} />
                </div>
                <div>
                  <p className="font-bold text-primary mb-1">Learning Hack:</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Try generating a quiz immediately after reading the notes. It increases retention by up to 40%!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
