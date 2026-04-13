import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Checkbox } from './ui/checkbox';
import { Badge } from './ui/badge';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Trash2, 
  Bell, 
  CheckCircle2, 
  Clock,
  LayoutList
} from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface StudyPlan {
  id: string;
  userId: string;
  title: string;
  topicId?: string;
  scheduledAt: any;
  completed: boolean;
  reminderSent: boolean;
  createdAt: any;
}

export default function StudyPlanner() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPlanTitle, setNewPlanTitle] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'study_plans'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('scheduledAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const plansData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StudyPlan));
      setPlans(plansData);
      setLoading(false);

      // Check for reminders
      const now = new Date();
      plansData.forEach(plan => {
        if (!plan.completed && !plan.reminderSent && plan.scheduledAt) {
          const scheduledDate = plan.scheduledAt.toDate();
          const diff = scheduledDate.getTime() - now.getTime();
          
          // If scheduled for now or within the next minute
          if (diff > -60000 && diff < 60000) {
            toast.info(`Study Reminder: ${plan.title}`, {
              description: "Time to start your study session!",
              duration: 10000,
            });
            // Mark as reminder sent
            updateDoc(doc(db, 'study_plans', plan.id), { reminderSent: true });
          }
        }
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'study_plans');
    });

    return () => unsubscribe();
  }, []);

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanTitle.trim() || !selectedDate || !auth.currentUser) return;

    try {
      await addDoc(collection(db, 'study_plans'), {
        userId: auth.currentUser.uid,
        title: newPlanTitle,
        scheduledAt: selectedDate,
        completed: false,
        reminderSent: false,
        createdAt: serverTimestamp(),
      });
      setNewPlanTitle('');
      toast.success('Study session scheduled!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'study_plans');
    }
  };

  const toggleComplete = async (id: string, completed: boolean) => {
    try {
      await updateDoc(doc(db, 'study_plans', id), { completed: !completed });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'study_plans');
    }
  };

  const deletePlan = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'study_plans', id));
      toast.error('Plan removed');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'study_plans');
    }
  };

  const upcomingPlans = plans.filter(p => !p.completed);
  const completedPlans = plans.filter(p => p.completed);

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold tracking-tight">Study Planner</h2>
        <p className="text-muted-foreground">Schedule your sessions and set daily goals</p>
      </header>

      <Card className="bg-primary/5 border-primary/10">
        <CardHeader>
          <CardTitle className="text-lg">Add New Session</CardTitle>
          <CardDescription>Plan your next study marathon</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddPlan} className="flex flex-col gap-4">
            <div className="flex-1">
              <Input
                placeholder="What are you studying today?"
                value={newPlanTitle}
                onChange={(e) => setNewPlanTitle(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Popover>
                <PopoverTrigger render={
                  <Button variant="outline" type="button" className="h-11 gap-2 w-full sm:min-w-[200px] justify-start font-normal">
                    <CalendarIcon size={18} />
                    {selectedDate ? format(selectedDate, 'PPP') : 'Pick a date'}
                  </Button>
                } />
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <Button type="submit" className="h-11 px-6 gap-2 w-full sm:w-auto">
                <Plus size={18} /> Schedule
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-8 md:grid-cols-2">
        <section className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Clock size={20} className="text-primary" />
            Upcoming Sessions
          </h3>
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {upcomingPlans.length > 0 ? (
                upcomingPlans.map((plan) => (
                  <motion.div
                    key={plan.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <Card className="hover:shadow-sm transition-shadow">
                      <CardContent className="p-4 flex items-center gap-4">
                        <Checkbox 
                          checked={plan.completed} 
                          onCheckedChange={() => toggleComplete(plan.id, plan.completed)}
                          className="h-5 w-5"
                        />
                        <div className="flex-1">
                          <p className="font-medium">{plan.title}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <CalendarIcon size={12} />
                            {format(plan.scheduledAt.toDate(), 'PPP')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="gap-1">
                            <Bell size={12} /> Reminder
                          </Badge>
                          <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => deletePlan(plan.id)}>
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              ) : (
                <div className="p-12 text-center border-2 border-dashed rounded-2xl text-muted-foreground">
                  <LayoutList size={40} className="mx-auto mb-3 opacity-20" />
                  <p>No upcoming sessions. Time to plan!</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <CheckCircle2 size={20} className="text-green-500" />
            Completed Goals
          </h3>
          <div className="space-y-3">
            {completedPlans.length > 0 ? (
              completedPlans.map((plan) => (
                <Card key={plan.id} className="opacity-60 bg-muted/30">
                  <CardContent className="p-4 flex items-center gap-4">
                    <Checkbox 
                      checked={plan.completed} 
                      onCheckedChange={() => toggleComplete(plan.id, plan.completed)}
                      className="h-5 w-5"
                    />
                    <div className="flex-1">
                      <p className="font-medium line-through">{plan.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Completed on {format(plan.scheduledAt.toDate(), 'PPP')}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deletePlan(plan.id)}>
                      <Trash2 size={16} />
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="p-12 text-center border-2 border-dashed rounded-2xl text-muted-foreground">
                <p>Complete your first goal to see it here!</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
