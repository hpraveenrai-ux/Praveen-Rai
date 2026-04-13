import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateMindMap } from '../lib/gemini';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { 
  Loader2, 
  BrainCircuit, 
  Download, 
  Share2, 
  Plus, 
  Minus,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { View } from '../App';

interface MindMapViewProps {
  topicId: string | null;
  onNavigate: (view: View) => void;
}

const MindMapNode = ({ node, depth = 0 }: { node: any, depth?: number }) => {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="flex flex-col items-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: depth * 0.1 }}
        className={`p-4 rounded-2xl border shadow-sm cursor-pointer transition-all hover:shadow-md ${
          depth === 0 ? 'bg-primary text-primary-foreground font-bold text-xl px-8' : 
          depth === 1 ? 'bg-secondary/20 border-secondary/30 font-semibold text-lg' : 
          'bg-card border-muted text-sm'
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2">
          {node.name}
          {hasChildren && (
            <span className="text-xs opacity-50">
              {isOpen ? <Minus size={12} /> : <Plus size={12} />}
            </span>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {isOpen && hasChildren && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex flex-col items-center mt-8 relative"
          >
            {/* Vertical line from parent */}
            <div className="absolute top-[-32px] left-1/2 w-px h-8 bg-muted-foreground/30" />
            
            <div className="flex gap-8 items-start relative">
              {/* Horizontal line connecting children */}
              {node.children.length > 1 && (
                <div className="absolute top-0 left-[10%] right-[10%] h-px bg-muted-foreground/30" />
              )}
              
              {node.children.map((child: any, i: number) => (
                <div key={i} className="relative pt-8">
                  {/* Vertical line to child */}
                  <div className="absolute top-0 left-1/2 w-px h-8 bg-muted-foreground/30" />
                  <MindMapNode node={child} depth={depth + 1} />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function MindMapView({ topicId, onNavigate }: MindMapViewProps) {
  const [loading, setLoading] = useState(false);
  const [mindMap, setMindMap] = useState<any>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (topicId) {
      loadOrCreateMindMap(topicId);
    }
  }, [topicId]);

  const loadOrCreateMindMap = async (id: string) => {
    setLoading(true);
    try {
      const topicRef = doc(db, 'study_topics', id);
      const topicSnap = await getDoc(topicRef);
      
      if (topicSnap.exists()) {
        const topicData = topicSnap.data();
        const mapData = await generateMindMap(topicData.topic, topicData.notes);
        
        const newMap = {
          userId: auth.currentUser?.uid,
          topicId: id,
          topic: topicData.topic,
          structure: mapData,
          createdAt: serverTimestamp(),
        };

        const mapRef = await addDoc(collection(db, 'mind_maps'), newMap);
        setMindMap({ id: mapRef.id, ...newMap });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg font-medium">Visualizing your topic...</p>
      </div>
    );
  }

  if (!mindMap) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center space-y-4">
          <BrainCircuit size={48} className="mx-auto text-muted-foreground" />
          <h3 className="text-xl font-bold">No Mind Map Selected</h3>
          <p className="text-muted-foreground">Go to Study Assistant and generate content for a topic first.</p>
          <Button onClick={() => onNavigate('assistant')}>Go to Assistant</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold">{mindMap.topic}</h3>
          <p className="text-sm text-muted-foreground">Interactive Mind Map</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => setZoom(prev => Math.max(0.5, prev - 0.1))}><Minus size={18} /></Button>
          <Button variant="outline" size="icon" onClick={() => setZoom(1)}><Maximize2 size={18} /></Button>
          <Button variant="outline" size="icon" onClick={() => setZoom(prev => Math.min(2, prev + 0.1))}><Plus size={18} /></Button>
          <Button variant="outline" className="gap-2 ml-4"><Download size={18} /> Export</Button>
        </div>
      </div>

      <Card className="overflow-hidden bg-muted/10 border-none shadow-inner min-h-[600px] relative">
        <div 
          className="absolute inset-0 p-20 flex justify-center overflow-auto transition-transform duration-300 origin-top"
          style={{ transform: `scale(${zoom})` }}
        >
          <MindMapNode node={mindMap.structure} />
        </div>
      </Card>

      <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 text-sm text-center">
        <p className="text-muted-foreground">Click on nodes to expand or collapse branches. Use zoom controls to navigate.</p>
      </div>
    </div>
  );
}
