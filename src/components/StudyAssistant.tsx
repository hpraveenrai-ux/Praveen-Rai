import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateStudyContent } from '../lib/gemini';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { 
  Search, 
  Loader2, 
  BookOpen, 
  FileText, 
  ListChecks, 
  Lightbulb,
  BrainCircuit,
  Download,
  Share2,
  Bookmark,
  Languages,
  Zap,
  RotateCw
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'motion/react';
import { View } from '../App';

interface StudyAssistantProps {
  topicId: string | null;
  onNavigate: (view: View) => void;
}

export default function StudyAssistant({ topicId, onNavigate }: StudyAssistantProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [topicData, setTopicData] = useState<any>(null);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('English');

  useEffect(() => {
    if (topicId) {
      loadTopic(topicId);
    }
  }, [topicId]);

  const loadTopic = async (id: string) => {
    setLoading(true);
    try {
      const docRef = doc(db, 'study_topics', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setTopicData({ id: docSnap.id, ...docSnap.data() });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `study_topics/${id}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setLoading(true);
    setError('');
    setTopicData(null);

    try {
      const content = await generateStudyContent(input, language);
      
      const docData = {
        userId: auth.currentUser?.uid,
        topic: input,
        ...content,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'study_topics'), docData);
      setTopicData({ id: docRef.id, ...docData });
    } catch (err: any) {
      setError('Failed to generate content. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-primary to-blue-600">
          Study Assistant
        </h2>
        <p className="text-lg text-muted-foreground">Master any topic with AI-powered explanations and notes.</p>
      </div>

      <Card className="border-none shadow-xl bg-linear-to-br from-primary/5 to-background overflow-hidden relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl" />
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSearch} className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="What do you want to learn today?"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="pl-12 h-14 text-lg shadow-sm w-full rounded-2xl border-primary/10 focus:border-primary/30 focus:ring-primary/20 transition-all"
                  disabled={loading}
                />
              </div>
              <Button type="submit" size="lg" disabled={loading} className="h-14 px-10 rounded-2xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-bold text-lg w-full sm:w-auto">
                {loading ? <Loader2 className="animate-spin mr-2" /> : <Zap className="mr-2" size={20} />}
                {loading ? 'Generating...' : 'Generate'}
              </Button>
            </div>
            
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <div className="flex items-center space-x-2 bg-muted/50 px-4 py-2 rounded-xl border border-primary/5">
                <Languages size={16} className="text-primary" />
                <Label htmlFor="language-mode" className="text-sm font-bold">
                  {language === 'English' ? 'English' : 'Hindi'}
                </Label>
                <Switch 
                  id="language-mode" 
                  checked={language === 'Hindi'}
                  onCheckedChange={(checked) => setLanguage(checked ? 'Hindi' : 'English')}
                />
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading && !topicData && (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <div className="text-center">
            <p className="text-lg font-medium">EduGenie is thinking...</p>
            <p className="text-sm text-muted-foreground">Gathering facts, structuring notes, and finding examples.</p>
          </div>
        </div>
      )}

      {error && (
        <Card className="border-destructive bg-destructive/5">
          <CardContent className="p-6 text-center space-y-4">
            <p className="text-destructive font-medium">{error}</p>
            <Button variant="outline" onClick={handleSearch} className="gap-2">
              <RotateCw size={16} /> Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {topicData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="flex flex-wrap gap-3 sm:gap-4">
            <Button variant="secondary" size="lg" className="gap-2 flex-1 sm:flex-none rounded-2xl shadow-sm hover:shadow-md transition-all" onClick={() => onNavigate('quiz')}>
              <BrainCircuit size={20} className="text-purple-500" /> 
              <span className="hidden sm:inline">Generate</span> Quiz
            </Button>
            <Button variant="secondary" size="lg" className="gap-2 flex-1 sm:flex-none rounded-2xl shadow-sm hover:shadow-md transition-all" onClick={() => onNavigate('flashcards')}>
              <Zap size={20} className="text-amber-500" /> 
              <span className="hidden sm:inline">Study</span> Cards
            </Button>
            <Button variant="secondary" size="lg" className="gap-2 flex-1 sm:flex-none rounded-2xl shadow-sm hover:shadow-md transition-all" onClick={() => onNavigate('mindmap')}>
              <BrainCircuit size={20} className="text-blue-500" /> 
              <span className="hidden sm:inline">View</span> Map
            </Button>
            <div className="flex-1" />
            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="rounded-xl">
                <Bookmark size={18} />
              </Button>
              <Button variant="outline" size="icon" className="rounded-xl">
                <Download size={18} />
              </Button>
            </div>
          </div>

          <Tabs defaultValue="explanation" className="w-full">
            <div className="w-full overflow-x-auto pb-4 scrollbar-hide">
              <TabsList className="flex w-full min-w-max md:grid md:grid-cols-4 h-auto p-1.5 bg-muted/50 rounded-2xl">
                <TabsTrigger value="explanation" className="gap-2 py-3 px-6 flex-1 rounded-xl data-active:shadow-lg transition-all"><Lightbulb size={18} /> Explanation</TabsTrigger>
                <TabsTrigger value="notes" className="gap-2 py-3 px-6 flex-1 rounded-xl data-active:shadow-lg transition-all"><FileText size={18} /> Notes</TabsTrigger>
                <TabsTrigger value="keypoints" className="gap-2 py-3 px-6 flex-1 rounded-xl data-active:shadow-lg transition-all"><ListChecks size={18} /> Key Points</TabsTrigger>
                <TabsTrigger value="examples" className="gap-2 py-3 px-6 flex-1 rounded-xl data-active:shadow-lg transition-all"><BookOpen size={18} /> Examples</TabsTrigger>
              </TabsList>
            </div>

            <div className="mt-4">
              <TabsContent value="explanation" className="mt-0 focus-visible:outline-none">
                <Card className="border-none shadow-xl bg-linear-to-br from-background to-muted/20 overflow-hidden">
                  <CardHeader className="border-b bg-muted/30">
                    <CardTitle className="text-3xl font-bold">{topicData.topic}</CardTitle>
                    <CardDescription className="text-base">Simple explanation for quick understanding</CardDescription>
                  </CardHeader>
                  <CardContent className="p-8">
                    <div className="markdown-body text-lg leading-relaxed">
                      <ReactMarkdown>{topicData.explanation}</ReactMarkdown>
                    </div>
                    <div className="mt-10 p-8 bg-primary/5 rounded-3xl border border-primary/10 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl" />
                      <h4 className="font-bold text-primary text-xl mb-3 flex items-center gap-2">
                        <Zap size={20} />
                        Quick Summary
                      </h4>
                      <p className="text-muted-foreground text-lg italic leading-relaxed">
                        {topicData.summary}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="notes" className="mt-0 focus-visible:outline-none">
                <Card className="border-none shadow-xl overflow-hidden">
                  <CardHeader className="border-b bg-muted/30">
                    <CardTitle className="text-2xl font-bold">Structured Notes</CardTitle>
                    <CardDescription className="text-base">Detailed breakdown of the topic</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <ScrollArea className="h-[600px]">
                      <div className="p-8 markdown-body">
                        <ReactMarkdown>{topicData.notes}</ReactMarkdown>
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="keypoints" className="mt-0 focus-visible:outline-none">
                <div className="grid gap-6 md:grid-cols-2">
                  {topicData.keyPoints.map((point: string, i: number) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Card className="h-full border-none shadow-lg hover:shadow-xl transition-all group">
                        <CardContent className="p-6 flex gap-4">
                          <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold group-hover:bg-primary group-hover:text-white transition-colors">
                            {i + 1}
                          </div>
                          <p className="text-lg font-medium leading-relaxed">{point}</p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="examples" className="mt-0 focus-visible:outline-none">
                <div className="space-y-6">
                  {topicData.examples.map((example: string, i: number) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <Card className="border-none shadow-lg bg-linear-to-r from-primary/5 to-transparent overflow-hidden">
                        <CardContent className="p-8">
                          <div className="flex items-start gap-6">
                            <div className="bg-primary/10 p-4 rounded-2xl text-primary shadow-inner">
                              <Lightbulb size={28} />
                            </div>
                            <div className="space-y-2">
                              <h4 className="font-bold text-xl text-primary">Example {i + 1}</h4>
                              <p className="text-lg text-muted-foreground leading-relaxed">{example}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </motion.div>
      )}
    </div>
  );
}
