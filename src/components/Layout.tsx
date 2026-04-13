import { ReactNode } from 'react';
import { User, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { Button } from './ui/button';
import { View } from '../App';
import { 
  LayoutDashboard, 
  Search, 
  BookOpen, 
  BrainCircuit, 
  BarChart3, 
  LogOut, 
  Menu,
  X,
  GraduationCap,
  LayoutList
} from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: ReactNode;
  currentView: View;
  onNavigate: (view: View) => void;
  user: User;
}

export default function Layout({ children, currentView, onNavigate, user }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'assistant', label: 'Study Assistant', icon: Search },
    { id: 'quiz', label: 'Quizzes', icon: BrainCircuit },
    { id: 'flashcards', label: 'Flashcards', icon: BookOpen },
    { id: 'planner', label: 'Planner', icon: LayoutList },
    { id: 'progress', label: 'Progress', icon: BarChart3 },
  ];

  const handleSignOut = () => signOut(auth);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-72 flex-col border-r bg-card/30 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-64 bg-primary/5 rounded-full -mt-32 -ml-32 blur-3xl opacity-50" />
        
        <div className="p-8 flex items-center gap-3 relative">
          <div className="bg-linear-to-br from-primary to-blue-600 p-2.5 rounded-xl text-primary-foreground shadow-lg shadow-primary/20">
            <GraduationCap size={28} />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight bg-clip-text text-transparent bg-linear-to-r from-foreground to-foreground/70">EduGenie</span>
        </div>
        
        <nav className="flex-1 px-4 space-y-1.5 relative">
          <div className="px-4 py-2">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Main Menu</p>
          </div>
          {navItems.map((item) => (
            <Button
              key={item.id}
              variant={currentView === item.id ? 'secondary' : 'ghost'}
              className={`w-full justify-start gap-3 h-12 rounded-xl transition-all duration-200 ${
                currentView === item.id 
                  ? 'bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20' 
                  : 'hover:bg-primary/5 hover:text-primary'
              }`}
              onClick={() => onNavigate(item.id as View)}
            >
              <item.icon size={20} className={currentView === item.id ? 'text-primary' : 'text-muted-foreground'} />
              <span className="font-medium">{item.label}</span>
              {currentView === item.id && (
                <motion.div 
                  layoutId="active-nav"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-primary"
                />
              )}
            </Button>
          ))}
        </nav>

        <div className="p-6 border-t bg-muted/5 relative">
          <div className="bg-background/50 p-4 rounded-2xl border border-border/50 space-y-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-linear-to-br from-primary/20 to-blue-600/20 flex items-center justify-center overflow-hidden border border-primary/10">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ''} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-primary">
                    {user.displayName?.[0] || user.email?.[0].toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{user.displayName || 'Student'}</p>
                <p className="text-[10px] text-muted-foreground truncate font-medium">{user.email}</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              className="w-full justify-start gap-2 text-xs font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg h-9" 
              onClick={handleSignOut}
            >
              <LogOut size={14} />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <GraduationCap className="text-primary" size={20} />
            <span className="font-bold text-lg">EduGenie</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || ''} className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-primary">
                  {user.displayName?.[0] || user.email?.[0].toUpperCase()}
                </span>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={20} />
            </Button>
          </div>
        </header>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 right-0 z-50 w-80 bg-background shadow-2xl md:hidden"
              >
                <div className="flex flex-col h-full">
                  <div className="flex items-center justify-between p-6 border-b">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="text-primary" size={24} />
                      <span className="font-bold text-xl">EduGenie</span>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(false)}>
                      <X size={24} />
                    </Button>
                  </div>
                  
                  <div className="p-6 border-b bg-muted/30">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                        {user.photoURL ? (
                          <img src={user.photoURL} alt={user.displayName || ''} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-lg font-bold text-primary">
                            {user.displayName?.[0] || user.email?.[0].toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">{user.displayName || 'Student'}</p>
                        <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                  </div>

                  <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => (
                      <Button
                        key={item.id}
                        variant={currentView === item.id ? 'secondary' : 'ghost'}
                        className="w-full justify-start gap-4 h-14 text-lg font-medium"
                        onClick={() => {
                          onNavigate(item.id as View);
                          setIsMobileMenuOpen(false);
                        }}
                      >
                        <item.icon size={24} />
                        {item.label}
                      </Button>
                    ))}
                  </nav>

                  <div className="p-6 border-t">
                    <Button variant="ghost" className="w-full justify-start gap-4 h-14 text-lg text-destructive hover:bg-destructive/10" onClick={handleSignOut}>
                      <LogOut size={24} />
                      Sign Out
                    </Button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-linear-to-b from-background to-muted/20 pb-24 md:pb-8">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="max-w-6xl mx-auto"
          >
            {children}
          </motion.div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-card/80 backdrop-blur-lg border-t flex items-center justify-around p-2 pb-6">
          {navItems.slice(0, 4).map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id as View)}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${
                currentView === item.id ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <item.icon size={22} className={currentView === item.id ? 'scale-110 transition-transform' : ''} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex flex-col items-center gap-1 p-2 text-muted-foreground"
          >
            <Menu size={22} />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
