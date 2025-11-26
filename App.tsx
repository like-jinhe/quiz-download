import React, { useState, useCallback, useEffect } from 'react';
import { AppState, Question, QuizResult, User, Role, ROLE_LABELS } from './types';
import { generateQuestions, analyzePerformance } from './services/geminiService';
import { authService } from './services/authService';
import { audioService } from './services/audioService';
import { Button } from './components/Button';
import { ProgressBar } from './components/ProgressBar';
import { LoadingView } from './components/LoadingView';
import { QuestionTimer } from './components/QuestionTimer';
import { AuthScreen } from './components/AuthScreen';
import { RoleSelector } from './components/RoleSelector';
import { Dashboard } from './components/Dashboard';
import { 
  BrainCircuit, 
  CheckCircle2, 
  XCircle,
  Share2,
  Sparkles,
  Zap,
  Clock,
  LogOut,
  User as UserIcon,
  Volume2,
  VolumeX
} from 'lucide-react';

// Confetti Component
const Confetti: React.FC = () => {
  const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
  return (
    <div className="confetti-container">
      {Array.from({ length: 50 }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.5;
        const color = colors[Math.floor(Math.random() * colors.length)];
        const xEnd = (Math.random() - 0.5) * 200 + 'px';
        const rotation = Math.random() * 360 + 'deg';
        
        return (
          <div
            key={i}
            className="confetti-piece animate-confetti"
            style={{
              left: `${left}%`,
              backgroundColor: color,
              animationDelay: `${delay}s`,
              // @ts-ignore custom properties for css
              '--x-end': xEnd,
              '--rotation': rotation
            }}
          />
        );
      })}
    </div>
  );
};

const TIME_LIMIT_PER_QUESTION = 35; // seconds

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.AUTH);
  const [user, setUser] = useState<User | null>(null);
  
  const [selectedRole, setSelectedRole] = useState<Role>(Role.GENERAL);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  
  // Interactive state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false); 
  const [showConfetti, setShowConfetti] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Check for existing session on mount
  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      setState(AppState.INTRO);
    } else {
      setState(AppState.AUTH);
    }
  }, []);

  const toggleMute = () => {
    const newVal = !isMuted;
    setIsMuted(newVal);
    audioService.setMute(newVal);
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    audioService.playSuccess();
    setState(AppState.INTRO);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    handleRetake(); 
    setState(AppState.AUTH);
  };

  const handleStartFlow = () => {
    audioService.playClick();
    setState(AppState.ROLE_SELECTION);
  };

  const handleRoleSelect = async (role: Role) => {
    setSelectedRole(role);
    setState(AppState.GENERATING);
    try {
      const q = await generateQuestions(role);
      setQuestions(q);
      setState(AppState.QUIZ);
    } catch (e) {
      console.error(e);
      setErrorMsg("无法连接到职场神经中枢，AI 罢工了。");
      audioService.playError();
      setState(AppState.ERROR);
    }
  };

  const handleAnswer = useCallback((optionId: string) => {
    if (isProcessing) return;
    audioService.playClick();
    setIsProcessing(true);
    setSelectedOptionId(optionId);

    // Record answer
    setAnswers(prev => ({
      ...prev,
      [questions[currentQuestionIndex].id]: optionId
    }));

    // Delay for visual feedback before moving to next
    setTimeout(() => {
      // Check correctness for audio feedback
      const isCorrect = optionId === questions[currentQuestionIndex].correctOptionId;
      if (isCorrect) {
        audioService.playSuccess();
        // Haptic feedback if available (mobile)
        if (navigator.vibrate) navigator.vibrate(50);
      } else {
        audioService.playError();
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      }

      setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex(prev => prev + 1);
          setSelectedOptionId(null);
          setIsProcessing(false);
        } else {
          finishQuiz();
        }
      }, 800); // Wait a bit after showing result
    }, 400); // Wait a bit to show selection
  }, [currentQuestionIndex, questions, isProcessing]);

  const handleTimeUp = useCallback(() => {
    if (isProcessing) return;
    audioService.playError();
    handleAnswer("TIMEOUT");
  }, [handleAnswer, isProcessing]);

  const finishQuiz = async () => {
    setState(AppState.ANALYZING);
    let correctCount = 0;
    
    // Calculate final results
    // We need to pass the answers to the analysis function
    // But since state updates are async, we recalculate derived data here
    const currentAnswers = { ...answers, [questions[currentQuestionIndex].id]: selectedOptionId || "TIMEOUT" };
    
    const history = questions.map(q => {
      const userAnswer = currentAnswers[q.id];
      const isCorrect = userAnswer === q.correctOptionId;
      if (isCorrect) correctCount++;
      return {
        question: q.text,
        category: q.category,
        correct: isCorrect
      };
    });

    try {
      const analysis = await analyzePerformance(correctCount, questions.length, history, selectedRole);
      setResult(analysis);
      setShowConfetti(true);
      audioService.playCelebration();
      
      // Save history
      if (user) {
        const historyItem = {
          timestamp: Date.now(),
          score: correctCount,
          total: questions.length,
          role: selectedRole,
          title: analysis.title
        };
        authService.saveHistory(user.username, historyItem);
        // Update local user state to reflect new history immediately
        setUser(prev => prev ? { ...prev, history: [...(prev.history || []), historyItem] } : null);
      }

      setState(AppState.RESULTS);
    } catch (e) {
      console.error(e);
      setErrorMsg("分析失败，可能是你的职场段位太高了。");
      setState(AppState.ERROR);
    }
  };

  const handleRetake = () => {
    audioService.playClick();
    setState(AppState.INTRO);
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setResult(null);
    setSelectedOptionId(null);
    setIsProcessing(false);
    setShowConfetti(false);
  };

  const handleShare = async () => {
    if (!result) return;
    audioService.playClick();
    
    const element = document.getElementById('result-card');
    const btn = document.getElementById('share-btn');
    
    if (!element) {
        alert("无法找到结果卡片");
        return;
    }
    
    const originalText = btn?.innerText || "分享结果";
    if (btn) btn.innerText = "生成中...";
    
    try {
      // @ts-ignore
      const canvas = await window.html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false
      });

      canvas.toBlob(async (blob: Blob | null) => {
        if (!blob) {
           if (btn) btn.innerText = originalText;
           return;
        }

        try {
          if (navigator.share && navigator.canShare) {
             const file = new File([blob], 'cognitive_report.png', { type: 'image/png' });
             const shareData = {
               files: [file],
               title: '我的职场脑力测试',
               text: `我的称号：${result.title}，击败了 ${result.percentile}% 的人！`
             };
             if (navigator.canShare(shareData)) {
               await navigator.share(shareData);
               if (btn) btn.innerText = originalText;
               return;
             }
          }

          if (navigator.clipboard && navigator.clipboard.write) {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob })
            ]);
            alert("✨ 结果图片已复制！快去粘贴分享吧。");
            if (btn) btn.innerText = originalText;
            return;
          }
          throw new Error("Fallback");
        } catch (err) {
          const link = document.createElement('a');
          link.download = `cognitive-report-${Date.now()}.png`;
          link.href = canvas.toDataURL();
          link.click();
          alert("✨ 图片已保存，请手动发送。");
        }
        if (btn) btn.innerText = originalText;
      });
    } catch (e) {
      console.error(e);
      alert("截图生成失败");
      if (btn) btn.innerText = originalText;
    }
  };

  // --- RENDERERS ---

  const renderIntro = () => (
    <div className="flex flex-col items-center text-center space-y-8 fade-in max-w-2xl mx-auto py-8">
      <div className="p-6 bg-indigo-50 rounded-full text-indigo-600 mb-2 shadow-inner ring-8 ring-indigo-50/50 cursor-pointer hover:scale-105 transition-transform" onClick={() => audioService.playSuccess()}>
        <BrainCircuit size={64} strokeWidth={1.5} />
      </div>
      
      <div>
        <h1 className="text-4xl font-bold text-slate-900 mb-3 tracking-tight">你好，{user?.username}</h1>
        <p className="text-lg text-slate-600 leading-relaxed max-w-md mx-auto">
          欢迎回到职场模拟沙盒。准备好接受来自AI老板的毒打了吗？
        </p>
      </div>

      {user?.history && user.history.length > 0 && (
        <Dashboard history={user.history} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full text-left">
        {[
          { icon: Zap, title: "职场模拟", desc: "程序员、PM、销售专属剧本" },
          { icon: Clock, title: "高压环境", desc: `每题 ${TIME_LIMIT_PER_QUESTION} 秒生死时速` },
          { icon: Sparkles, title: "职业进化", desc: "从实习生到合伙人" }
        ].map((item, i) => (
          <div key={i} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-shadow">
            <item.icon className="text-indigo-500 mb-2" size={24} />
            <span className="font-semibold text-slate-800 text-sm">{item.title}</span>
            <span className="text-slate-400 text-xs">{item.desc}</span>
          </div>
        ))}
      </div>

      <div className="w-full pt-4 max-w-md">
        <Button onClick={handleStartFlow} fullWidth className="text-lg py-4 btn-scale shadow-xl shadow-indigo-200/50">
          开始新的挑战
        </Button>
      </div>
    </div>
  );

  const renderQuiz = () => {
    const question = questions[currentQuestionIndex];
    
    return (
      <div className="w-full max-w-2xl mx-auto fade-in relative">
        <div className="mb-4 flex justify-between items-end px-1">
           <span className="text-xs font-bold tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase">
            {ROLE_LABELS[selectedRole]} / {question.category}
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Q{currentQuestionIndex + 1}/{questions.length}
          </span>
        </div>

        <QuestionTimer 
          duration={TIME_LIMIT_PER_QUESTION} 
          onTimeUp={handleTimeUp} 
          isActive={!isProcessing}
          keyProp={currentQuestionIndex}
        />

        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-10 mb-6 min-h-[320px] flex flex-col justify-center relative overflow-hidden">
          <div className="absolute top-[-50px] right-[-50px] w-32 h-32 bg-slate-50 rounded-full blur-3xl opacity-60 pointer-events-none"></div>

          <h2 className="text-2xl md:text-3xl font-semibold text-slate-800 mb-8 leading-snug relative z-10">
            {question.text}
          </h2>

          <div className="space-y-3 relative z-10">
            {question.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isCorrect = opt.id === question.correctOptionId;
              
              let btnClass = "border-slate-100 hover:border-slate-300 text-slate-600 hover:bg-slate-50";
              let circleClass = "border-slate-200 text-slate-400 group-hover:border-slate-400";
              let icon = null;

              if (isProcessing) {
                if (isSelected) {
                    if (isCorrect) {
                        btnClass = "border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500";
                        circleClass = "bg-emerald-500 border-emerald-500 text-white";
                        icon = <CheckCircle2 className="ml-auto text-emerald-500 animate-bounce" size={20} />;
                    } else {
                        btnClass = "border-rose-500 bg-rose-50 text-rose-700 ring-1 ring-rose-500";
                        circleClass = "bg-rose-500 border-rose-500 text-white";
                        icon = <XCircle className="ml-auto text-rose-500" size={20} />;
                    }
                } else {
                   btnClass = "opacity-50 border-slate-100";
                }
              } else if (isSelected) {
                 btnClass = "border-indigo-600 bg-indigo-50 text-indigo-900";
              }

              return (
                <button
                  key={opt.id}
                  onClick={() => handleAnswer(opt.id)}
                  disabled={isProcessing}
                  onMouseEnter={() => !isProcessing && audioService.playHover()}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 flex items-center group btn-scale ${btnClass}`}
                >
                  <span className={`
                    w-8 h-8 rounded-full border flex items-center justify-center mr-4 text-sm font-bold transition-colors shrink-0
                    ${circleClass}
                  `}>
                    {opt.id}
                  </span>
                  <span className="font-medium">{opt.text}</span>
                  {icon}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    if (!result) return null;

    return (
      <div className="max-w-2xl mx-auto fade-in space-y-8 pb-12 relative">
        {showConfetti && <Confetti />}
        
        <div id="result-card" className="bg-white rounded-3xl shadow-2xl overflow-hidden transform transition-all hover:shadow-indigo-200/50 duration-500">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-12 text-center relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-full opacity-20">
                <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
                <div className="absolute left-0 bottom-0 w-64 h-64 bg-pink-500 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2 opacity-50"></div>
             </div>

             <div className="relative z-10">
               <div className="inline-block px-3 py-1 rounded-full border border-white/20 text-white/60 text-xs font-medium mb-6 backdrop-blur-sm">
                 {user?.username} · {ROLE_LABELS[selectedRole]} · 脑力评估
               </div>
               
               <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 drop-shadow-lg">
                 {result.title}
               </h2>
               
               <div className="flex justify-center items-baseline gap-1 mb-8">
                  <span className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 to-white">
                    {result.score}
                  </span>
                  <span className="text-xl text-indigo-300">/{result.totalQuestions}</span>
               </div>

               <div className="flex flex-wrap justify-center gap-3">
                  {result.traits.map((t, i) => (
                    <span key={i} className="bg-white/10 text-indigo-100 px-4 py-1.5 rounded-full text-sm backdrop-blur-md border border-white/10 shadow-lg">
                      #{t}
                    </span>
                  ))}
               </div>
             </div>
          </div>

          <div className="p-8 md:p-10">
            <div className="mb-8">
              <h4 className="text-slate-900 font-bold text-lg mb-3 flex items-center gap-2">
                <Sparkles className="text-amber-500" size={18}/>
                AI 毒舌点评
              </h4>
              <p className="text-slate-600 leading-relaxed text-justify">
                {result.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
                <Button id="share-btn" variant="primary" onClick={handleShare} className="flex items-center justify-center gap-2 btn-scale">
                  <Share2 size={18} />
                  分享战绩
                </Button>
                <Button variant="outline" onClick={handleRetake} className="btn-scale">
                  返回首页
                </Button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-bold text-slate-800 px-2 flex items-center gap-2">
            <CheckCircle2 size={20} className="text-slate-400"/>
            复盘时刻
          </h3>
          <div className="space-y-4">
            {questions.map((q, index) => {
              const userAnswerId = answers[q.id];
              const isCorrect = userAnswerId === q.correctOptionId;

              return (
                <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm transition-all hover:shadow-md">
                  <div className="flex items-start gap-3 mb-4">
                    <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${isCorrect ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-slate-800 font-medium">{q.text}</p>
                    </div>
                    {isCorrect ? (
                      <CheckCircle2 className="text-emerald-500 flex-shrink-0" size={20} />
                    ) : (
                      <XCircle className="text-rose-500 flex-shrink-0" size={20} />
                    )}
                  </div>

                  <div className="space-y-2 pl-9">
                    {q.options.map((opt) => {
                      const isCorrectOption = q.correctOptionId === opt.id;
                      const isSelected = userAnswerId === opt.id;
                      let optionStyle = "border-slate-100 bg-slate-50 text-slate-400 opacity-60";
                      let icon = null;

                      if (isCorrectOption) {
                        optionStyle = "border-emerald-200 bg-emerald-50 text-emerald-800 font-medium ring-1 ring-emerald-200 opacity-100";
                        icon = <span className="text-xs font-bold uppercase text-emerald-600 ml-2">正确答案</span>;
                      } else if (isSelected) { 
                        optionStyle = "border-rose-200 bg-rose-50 text-rose-800 ring-1 ring-rose-200 opacity-100";
                        icon = <span className="text-xs font-bold uppercase text-rose-600 ml-2">你的选择</span>;
                      }

                      return (
                        <div key={opt.id} className={`flex items-center justify-between p-3 rounded-lg border text-sm ${optionStyle}`}>
                          <div className="flex items-center gap-3">
                            <span className="font-bold opacity-70 w-4">{opt.id}</span>
                            <span>{opt.text}</span>
                          </div>
                          {icon}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="w-full bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setState(AppState.INTRO)}>
          <BrainCircuit className="text-indigo-600" />
          <span className="font-bold text-slate-800 tracking-tight hidden md:inline">认知地平线</span>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={toggleMute} className="text-slate-400 hover:text-indigo-600 transition-colors p-2 rounded-full hover:bg-slate-100">
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {user && (
            <div className="hidden md:flex items-center gap-2 text-sm text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
               <UserIcon size={14} />
               <span>{user.username}</span>
            </div>
          )}
          
          {user && (
             <button onClick={handleLogout} className="text-slate-400 hover:text-rose-500 transition-colors p-2 rounded-full hover:bg-slate-100" title="登出">
                <LogOut size={18} />
             </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 md:py-12 flex flex-col">
        {state === AppState.AUTH && (
          <AuthScreen onLoginSuccess={handleLoginSuccess} />
        )}
        
        {state === AppState.INTRO && renderIntro()}
        
        {state === AppState.ROLE_SELECTION && (
          <RoleSelector onSelect={handleRoleSelect} />
        )}
        
        {state === AppState.GENERATING && (
          <LoadingView 
            text={`正在生成${ROLE_LABELS[selectedRole]}专属考题...`} 
            subtext="AI 正在查阅您的行业黑话词典..." 
          />
        )}
        {state === AppState.QUIZ && renderQuiz()}
        {state === AppState.ANALYZING && (
          <LoadingView 
            text="正在计算脑回路..." 
            subtext="AI 正在对比你与行业大佬的差距..." 
          />
        )}
        {state === AppState.RESULTS && renderResults()}
        {state === AppState.ERROR && (
          <div className="text-center text-rose-500 fade-in mt-20">
            <div className="bg-rose-50 p-6 rounded-full inline-block mb-4">
              <XCircle size={48} />
            </div>
            <h2 className="text-xl font-bold mb-2">系统崩溃</h2>
            <p className="mb-6">{errorMsg}</p>
            <Button onClick={handleRetake}>返回首页</Button>
          </div>
        )}
      </main>

      <footer className="py-6 text-center text-slate-400 text-xs px-4">
        <p>本测试仅供娱乐，请勿用于真实招聘或绩效考核。</p>
        <p className="mt-1 opacity-60">Generated by Gemini 2.5 Flash • Designed for Workplace Survival</p>
      </footer>
    </div>
  );
};

export default App;