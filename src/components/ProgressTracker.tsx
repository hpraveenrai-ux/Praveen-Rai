import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collectionGroup, query, where, onSnapshot, collection } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  Award,
  BookOpen,
  BrainCircuit,
  Clock
} from 'lucide-react';
import { motion } from 'motion/react';

export default function ProgressTracker() {
  const [progressData, setProgressData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    // Using collectionGroup to get all topic progress for this user
    const q = query(
      collectionGroup(db, 'topics'),
      where('userId', '==', auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProgressData(data);
      setLoading(false);
    }, (error) => {
      // If collectionGroup fails (needs index), fallback to a simpler query or handle it
      console.error('Progress fetch error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const stats = [
    { label: 'Topics Studied', value: progressData.length, icon: BookOpen, color: 'text-blue-500' },
    { label: 'Quizzes Taken', value: progressData.reduce((acc, curr) => acc + (curr.quizScores?.length || 0), 0), icon: BrainCircuit, color: 'text-purple-500' },
    { label: 'Avg. Accuracy', value: `${Math.round(progressData.reduce((acc, curr) => acc + (curr.averageScore || 0), 0) / (progressData.length || 1) * 10)}%`, icon: Target, color: 'text-green-500' },
    { label: 'Study Streak', value: '5 Days', icon: TrendingUp, color: 'text-orange-500' },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">Your Progress</h2>
        <p className="text-muted-foreground">Track your learning journey and celebrate your achievements</p>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card>
              <CardContent className="p-6 flex items-center gap-4">
                <div className={`p-3 rounded-xl bg-muted/50 ${stat.color}`}>
                  <stat.icon size={24} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <section className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" />
            Topic Mastery
          </h3>
          <div className="space-y-4">
            {progressData.length > 0 ? (
              progressData.map((item, i) => (
                <Card key={i}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{item.topic}</p>
                      <Badge variant={item.averageScore > 7 ? 'default' : 'secondary'}>
                        {item.averageScore > 7 ? 'Mastered' : 'Learning'}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Accuracy</span>
                        <span>{Math.round(item.averageScore * 10)}%</span>
                      </div>
                      <Progress value={item.averageScore * 10} className="h-2" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="border-dashed">
                <CardContent className="p-12 text-center text-muted-foreground">
                  Complete your first quiz to see topic mastery here.
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Award size={20} className="text-yellow-500" />
            Achievements
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { title: 'Early Bird', desc: 'Studied before 8 AM', icon: Clock, earned: true },
              { title: 'Quiz Master', desc: '100% on 3 quizzes', icon: BrainCircuit, earned: false },
              { title: 'Knowledge Seeker', desc: 'Generated 10 topics', icon: BookOpen, earned: true },
              { title: 'Streak King', desc: '7 day study streak', icon: TrendingUp, earned: false },
            ].map((badge, i) => (
              <Card key={i} className={badge.earned ? 'bg-primary/5 border-primary/20' : 'opacity-50 grayscale'}>
                <CardContent className="p-4 text-center space-y-2">
                  <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center ${badge.earned ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    <badge.icon size={24} />
                  </div>
                  <p className="font-bold text-sm">{badge.title}</p>
                  <p className="text-xs text-muted-foreground">{badge.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
