
import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { 
    BookOpen, Mic2, Star, Trophy, List, HelpCircle, 
    Sparkles, Volume2, XCircle, CheckCircle, Info, 
    CircleStop, Award, ChevronRight
} from 'lucide-react';

// --- CONSTANTS ---
// 将演讲稿拆分为更细致的句子
const DEFAULT_SPEECH = {
    title: "Take with Moderation, Use with Restraint",
    sentences: [
        { id: "s1", english: "Distinguished judges, ladies and gentlemen.", chinese: "尊敬的评委，女士们，先生们。", ipa: "/dɪˈstɪŋɡwɪʃt ˈdʒʌdʒɪz/" },
        { id: "s2", english: "There is an ancient Chinese wisdom that says: 'Heaven and Earth have great beauty but do not speak.'", chinese: "中国古代智慧有云：“天地有大美而不言。”", ipa: "/ˈeɪnʃənt ˈtʃaɪniːz ˈwɪzdəm/" },
        { id: "s3", english: "Yet, today, the silence is broken by a pressing question: How do we survive in a world of finite resources?", chinese: "然而今天，这种沉静被一个紧迫的问题打破了：我们如何在一个资源有限的世界中生存？", ipa: "/ˈfaɪnaɪt rɪˈsɔːrsɪz/" },
        { id: "s4", english: "The answer lies in our theme: 'Take with Moderation, Use with Restraint.'", chinese: "答案就在我们的主题中：“取之有度，用之有节”。", ipa: "/teɪk wɪð ˌmɑːdəˈreɪʃn/" },
        { id: "s5", english: "It is a philosophy of balance.", chinese: "这是一种平衡的哲学。", ipa: "/fəˈlɑːsəfi əv ˈbæləns/" },
        { id: "s6", english: "To 'take with moderation' means respecting the cycles of nature, harvesting only what we truly need.", chinese: "“取之有度”意味着尊重自然规律，只获取真正需要的东西。", ipa: "/rɪˈspektɪŋ ðə ˈsaɪklz/" },
        { id: "s7", english: "To 'use with restraint' means living a life of quality over quantity.", chinese: "“用之有节”则意味着追求高质量的生活，而非单纯的数量。", ipa: "/juːz wɪð rɪˈstreɪnt/" },
        { id: "s8", english: "In our fast-paced consumerist society, we are often tempted to take endlessly.", chinese: "在节奏飞快的消费主义社会，我们常受诱惑而无止境地索取。", ipa: "/kənˈsuːmərɪst səˈsaɪəti/" },
        { id: "s9", english: "But true wisdom suggests that when we over-exploit the earth, we are essentially borrowing from our children's future.", chinese: "但真正的智慧告诉我们，过度开发地球本质上是在透支子孙后代的未来。", ipa: "/ˌoʊvərɪkˈsplɔɪt/" },
        { id: "s10", english: "Restraint is not poverty; it is the ultimate form of self-discipline.", chinese: "节制并非贫困，而是自律的最高形式。", ipa: "/ˈʌltɪmət fɔːrm/" },
        { id: "s11", english: "As high school students, we are the architects of the next era.", chinese: "作为高中生，我们是下一个时代的构建者。", ipa: "/ˈɑːrkɪtekts/" },
        { id: "s12", english: "Let us carry this torch of moderation in our hearts.", chinese: "让我们心中高举这把“节度”之火。", ipa: "/tɔːrtʃ əv ˌmɑːdəˈreɪʃn/" },
        { id: "s13", english: "By taking wisely and using sparingly, we ensure that the 'great beauty' of our world remains vibrant for generations to come.", chinese: "通过明智的索取和节制的消费，我们能确保这个世界的“大美”代代相传。", ipa: "/ˈvaɪbrənt/" },
        { id: "s14", english: "Thank you!", chinese: "谢谢大家！", ipa: "/θæŋk juː/" }
    ]
};

// --- UTILS ---
const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

const decodeAudio = async (base64: string, ctx: AudioContext) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
    return buffer;
};

// --- COMPONENTS ---
const SentenceCard = ({ 
    sentence, onPlay, onRecord, scoringData, 
    isCompleted, onToggleComplete, isLoadingAudio, isRecording 
}: any) => {
    const [showIPA, setShowIPA] = useState(false);

    return (
        <div className={`group p-5 rounded-2xl transition-all duration-300 border ${isCompleted ? 'bg-green-50 border-green-200 shadow-sm' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-md shadow-sm'}`}>
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">Sentence {sentence.id.replace('s', '')}</span>
                    {scoringData && (
                        <div className={`text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${scoringData.score >= 80 ? 'bg-green-500' : 'bg-indigo-500'}`}>
                            <Award size={10} /> {scoringData.score}分
                        </div>
                    )}
                </div>
                <button 
                    onClick={onToggleComplete}
                    className={`p-1 rounded-full transition-colors ${isCompleted ? 'text-green-600' : 'text-slate-200 hover:text-green-400'}`}
                >
                    <CheckCircle size={20} fill={isCompleted ? "currentColor" : "none"} />
                </button>
            </div>

            <div className="mb-4">
                <p className="text-base md:text-lg font-semibold text-slate-800 leading-relaxed mb-1">
                    {sentence.english}
                </p>
                <p className="text-sm text-slate-400 font-normal">
                    {sentence.chinese}
                </p>
            </div>

            {showIPA && (
                <div className="mb-4 text-xs font-mono text-indigo-500 bg-indigo-50/40 p-2 rounded-lg border border-indigo-100/50 flex items-center gap-2">
                    <span className="opacity-50">[IPA]</span> {sentence.ipa}
                </div>
            )}

            {scoringData && (
                <div className="mb-4 p-3 bg-white/60 rounded-xl border border-indigo-100/50 text-xs animate-in fade-in duration-500">
                    <p className="text-indigo-700 leading-snug"><span className="font-bold mr-1">AI 建议:</span>{scoringData.feedback}</p>
                </div>
            )}

            <div className="flex items-center gap-2 mt-2">
                <button 
                    onClick={() => onPlay(sentence)}
                    disabled={isLoadingAudio || isRecording}
                    className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-30"
                    title="标准朗读"
                >
                    {isLoadingAudio ? <div className="animate-spin h-5 w-5 border-2 border-indigo-600 border-t-transparent rounded-full" /> : <Volume2 size={20} />}
                </button>
                
                <button 
                    onClick={() => onRecord(sentence)}
                    disabled={isLoadingAudio}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95 ${
                        isRecording 
                        ? 'bg-red-500 text-white recording-pulse' 
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                >
                    {isRecording ? <CircleStop size={18} /> : <Mic2 size={18} />}
                    {isRecording ? '停止录音' : '开始跟读'}
                </button>

                <button 
                    onClick={() => setShowIPA(!showIPA)}
                    className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                    title="音标提示"
                >
                    <Info size={20} />
                </button>
            </div>
        </div>
    );
};

// --- MAIN APP ---
const App = () => {
    const [speech] = useState(DEFAULT_SPEECH);
    const [completedSegments, setCompletedSegments] = useState<Set<string>>(new Set());
    const [scores, setScores] = useState<Record<string, {score: number, feedback: string}>>({});
    const [activeTab, setActiveTab] = useState<'reading' | 'analysis' | 'preview'>('reading');
    const [isGeneratingAudio, setIsGeneratingAudio] = useState<string | null>(null);
    const [activeRecordingId, setActiveRecordingId] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showIntro, setShowIntro] = useState(true);

    const audioContextRef = useRef<AudioContext | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        return () => {
            audioContextRef.current?.close();
        };
    }, []);

    const handlePlayAudio = async (sentence: any) => {
        if (isGeneratingAudio || !audioContextRef.current) return;
        setIsGeneratingAudio(sentence.id);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: `Read this single sentence naturally for an English speech contest: ${sentence.english}` }] }],
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
                },
            });
            const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (base64) {
                const buffer = await decodeAudio(base64, audioContextRef.current);
                const source = audioContextRef.current.createBufferSource();
                source.buffer = buffer;
                source.connect(audioContextRef.current.destination);
                source.start();
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsGeneratingAudio(null);
        }
    };

    const handleRecord = async (sentence: any) => {
        if (activeRecordingId === sentence.id) {
            if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
            setActiveRecordingId(null);
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaRecorderRef.current = new MediaRecorder(stream);
                chunksRef.current = [];
                
                mediaRecorderRef.current.ondataavailable = (e) => chunksRef.current.push(e.data);
                mediaRecorderRef.current.onstop = async () => {
                    const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                    analyzeAudio(sentence, blob);
                    stream.getTracks().forEach(track => track.stop());
                };
                
                mediaRecorderRef.current.start();
                setActiveRecordingId(sentence.id);
            } catch (err) {
                alert("无法访问麦克风，请检查权限设置。");
            }
        }
    };

    const analyzeAudio = async (sentence: any, blob: Blob) => {
        setIsAnalyzing(true);
        try {
            const base64Audio = await blobToBase64(blob);
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: [
                    { text: `你是一位专业英语演讲教练。请听学生朗读这一句：“${sentence.english}”。
                    任务：
                    1. 评分：0-100分（从发音准确性、流利度、情感表达三个维度）。
                    2. 反馈：用一句简短的中文指出学生需要改进的具体发音词汇或重音位置。
                    请严格按照JSON格式返回：{"score": number, "feedback": "string"}` },
                    { inlineData: { mimeType: 'audio/webm', data: base64Audio } }
                ],
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            score: { type: Type.NUMBER },
                            feedback: { type: Type.STRING }
                        },
                        required: ["score", "feedback"]
                    }
                }
            });

            const result = JSON.parse(response.text);
            setScores(prev => ({ ...prev, [sentence.id]: result }));
            if (result.score >= 80) {
                const newSet = new Set(completedSegments);
                newSet.add(sentence.id);
                setCompletedSegments(newSet);
            }
        } catch (e) {
            console.error("Analysis failed", e);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const toggleComplete = (id: string) => {
        const newSet = new Set(completedSegments);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setCompletedSegments(newSet);
    };

    const progress = Math.round((completedSegments.size / speech.sentences.length) * 100);

    return (
        <div className="min-h-screen bg-slate-50 pb-24 font-sans selection:bg-indigo-100">
            <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-4">
                <div className="max-w-4xl mx-auto h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-indigo-200 shadow-lg">
                            <Trophy className="text-white" size={20} />
                        </div>
                        <div>
                            <h1 className="text-lg font-black text-slate-800 tracking-tight leading-none mb-1">SpeechMaster</h1>
                            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Contest Coach</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">总体掌握度</p>
                            <div className="w-24 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                                <div className="h-full bg-indigo-500 transition-all duration-1000 ease-out" style={{ width: `${progress}%` }}></div>
                            </div>
                        </div>
                        <div className="flex flex-col items-center">
                            <span className="text-xl font-black text-indigo-600 leading-none">{progress}%</span>
                        </div>
                    </div>
                </div>
            </header>

            <section className="bg-slate-900 text-white py-14 px-6 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500 via-transparent to-transparent"></div>
                <div className="max-w-3xl mx-auto relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full border border-white/10 mb-6 backdrop-blur-sm">
                        <Star className="text-amber-400" size={12} fill="currentColor" />
                        <span className="text-[10px] font-bold tracking-[0.2em] uppercase">外研社杯备赛专版</span>
                    </div>
                    <h2 className="serif text-3xl md:text-5xl lg:text-6xl mb-6 leading-tight font-bold">
                        Take with Moderation,<br/>
                        <span className="text-indigo-400">Use with Restraint.</span>
                    </h2>
                    <p className="text-slate-400 text-base md:text-lg max-w-xl mx-auto font-medium italic opacity-80">
                        "取之有度，用之有节 — 寻求万物平衡之道"
                    </p>
                </div>
            </section>

            <main className="max-w-2xl mx-auto px-4 -mt-10 relative z-20">
                <div className="flex bg-white p-1 rounded-2xl shadow-2xl border border-slate-200/50 mb-8 overflow-hidden sticky top-20 z-30">
                    {(['reading', 'analysis', 'preview'] as const).map(tab => (
                        <button 
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${activeTab === tab ? 'bg-indigo-600 text-white shadow-xl scale-[1.02]' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            {tab === 'reading' && <BookOpen size={16} />}
                            {tab === 'analysis' && <Award size={16} />}
                            {tab === 'preview' && <List size={16} />}
                            <span>{tab === 'reading' ? '分句练习' : tab === 'analysis' ? '成绩汇总' : '全篇速读'}</span>
                        </button>
                    ))}
                </div>

                {isAnalyzing && (
                    <div className="mb-6 p-4 bg-indigo-600 text-white rounded-2xl flex items-center justify-center gap-3 animate-pulse shadow-xl border border-indigo-400">
                        <Sparkles className="animate-spin" size={20} />
                        <span className="font-bold text-sm">AI 正在精准分析你的发音细节...</span>
                    </div>
                )}

                {activeTab === 'reading' && (
                    <div className="space-y-4">
                        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-3 mb-6">
                            <Info className="text-amber-500 shrink-0" size={18} />
                            <p className="text-xs text-amber-800 font-medium leading-relaxed">
                                建议每一句都尝试通过“开始跟读”获得 AI 评分。得分 80 以上将自动标记为已掌握。
                            </p>
                        </div>
                        {speech.sentences.map(s => (
                            <SentenceCard 
                                key={s.id} 
                                sentence={s}
                                onPlay={handlePlayAudio}
                                onRecord={handleRecord}
                                onToggleComplete={() => toggleComplete(s.id)}
                                isCompleted={completedSegments.has(s.id)}
                                isLoadingAudio={isGeneratingAudio === s.id}
                                isRecording={activeRecordingId === s.id}
                                scoringData={scores[s.id]}
                            />
                        ))}
                    </div>
                )}

                {activeTab === 'analysis' && (
                    <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center">
                                <Trophy size={28} />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-slate-800">学习成就榜</h3>
                                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Achievements</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            {speech.sentences.map(s => (
                                <div key={s.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-indigo-200 transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${scores[s.id] ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-400'}`}>
                                            {scores[s.id] ? <Award size={20} /> : <div className="text-xs font-bold">{s.id.replace('s', '')}</div>}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-slate-700 mb-0.5">Sentence {s.id.replace('s', '')}</p>
                                            <p className="text-[10px] text-slate-400 truncate max-w-[200px] italic">"{s.english}"</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className={`text-xl font-black tabular-nums ${scores[s.id]?.score >= 80 ? 'text-green-600' : (scores[s.id] ? 'text-indigo-600' : 'text-slate-300')}`}>
                                            {scores[s.id]?.score || '--'}
                                        </div>
                                        <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">SCORE</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-8 pt-8 border-t border-slate-100">
                            <p className="text-xs text-slate-500 text-center font-medium leading-relaxed">
                                继续加油！完成复赛视频上传前，建议所有句子都达到 85 分以上。
                            </p>
                        </div>
                    </div>
                )}

                {activeTab === 'preview' && (
                    <div className="bg-white p-10 rounded-3xl shadow-xl border border-slate-100">
                        <div className="text-center mb-10">
                            <h3 className="serif text-3xl text-slate-900 font-bold mb-2">Final Script Preview</h3>
                            <div className="w-16 h-1 bg-indigo-600 rounded-full mx-auto"></div>
                        </div>
                        <div className="space-y-10">
                            {speech.sentences.map(s => (
                                <div key={s.id} className="relative pl-10">
                                    <div className="absolute left-0 top-1 text-xs font-black text-indigo-200 select-none">
                                        {s.id.replace('s', '').padStart(2, '0')}
                                    </div>
                                    <p className="text-lg leading-relaxed text-slate-800 font-semibold mb-3">{s.english}</p>
                                    <p className="text-sm text-slate-400 leading-relaxed font-medium">{s.chinese}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-16 flex flex-col gap-3">
                            <button 
                                onClick={() => window.print()}
                                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl active:scale-[0.98]"
                            >
                                <List size={20} /> 导出/打印演讲稿
                            </button>
                            <p className="text-[10px] text-slate-400 text-center font-bold uppercase tracking-widest">Suggested Speech Time: ~110 Seconds</p>
                        </div>
                    </div>
                )}
            </main>

            {showIntro && (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] p-10 max-w-md shadow-2xl relative animate-in zoom-in fade-in duration-500">
                        <button onClick={() => setShowIntro(false)} className="absolute top-6 right-6 text-slate-300 hover:text-slate-900 transition-colors">
                            <XCircle size={28} />
                        </button>
                        <div className="bg-indigo-600 w-16 h-16 rounded-[1.25rem] flex items-center justify-center text-white mb-6 shadow-indigo-200 shadow-xl">
                            <Sparkles size={32} />
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">外研社杯备考模式</h3>
                        <p className="text-slate-500 mb-8 leading-relaxed text-base font-medium">
                            我们已将演讲稿拆分为 <span className="text-indigo-600 font-bold">14 个关键句</span>，现在你可以：
                            <ul className="mt-4 space-y-4">
                                <li className="flex items-start gap-3">
                                    <div className="bg-indigo-100 p-1 rounded-md shrink-0 mt-0.5"><CheckCircle className="text-indigo-600" size={14} /></div>
                                    <span className="text-sm text-slate-700"><b>分句精准突破</b>：逐句跟读，直到发音完美</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <div className="bg-indigo-100 p-1 rounded-md shrink-0 mt-0.5"><CheckCircle className="text-indigo-600" size={14} /></div>
                                    <span className="text-sm text-slate-700"><b>实时 AI 打分</b>：基于大赛标准的流利度与重音分析</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <div className="bg-indigo-100 p-1 rounded-md shrink-0 mt-0.5"><CheckCircle className="text-indigo-600" size={14} /></div>
                                    <span className="text-sm text-slate-700"><b>情感节奏指导</b>：每句话都有专属教练反馈</span>
                                </li>
                            </ul>
                        </p>
                        <button 
                            onClick={() => setShowIntro(false)}
                            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-indigo-200 shadow-xl active:scale-95"
                        >
                            开始挑战
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<App />);
