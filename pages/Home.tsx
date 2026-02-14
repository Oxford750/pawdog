
import React, { useState, useEffect, useRef } from 'react';
import { Dog, ShieldCheck, CreditCard, Facebook, Twitter, Instagram, Mail, MapPin, Phone, Upload, X, PlusCircle, Trash2, Video, Image as ImageIcon, Target, Camera, Sparkles, Loader2, Info, ChevronRight, CheckCircle2, Activity, Home as HomeIcon, Utensils, Award, Building2, Landmark, Zap, Ticket, Copy } from 'lucide-react';
import DonationCard from '../components/DonationCard';
import { DonationTier, RescueAppeal, DogInfo } from '../types';
import { initiatePayFastPayment } from '../services/payfastService';
import { BANK_DETAILS } from '../constants';
import { toast } from 'sonner';
import { GoogleGenAI, Type } from "@google/genai";

const DONATION_TIERS: DonationTier[] = [
  { id: 't1', amount: 50, label: 'Kibble Hero', description: 'Provides a week of nutritional meals for a rescued puppy waiting for a forever home.' },
  { id: 't2', amount: 250, label: 'Vet Care Support', description: 'Covers essential vaccinations and health check-ups for a newly rescued dog.' },
  { id: 't3', amount: 500, label: 'Shelter Guardian', description: 'Supports our facility maintenance and provides warm bedding for dozens of animals.' },
  { id: 't4', amount: 1000, label: 'Critical Care', description: 'Emergency medical funding for injured or sick animals needing immediate surgery.' }
];

const ASSISTED_DOGS = [
  { id: 1, name: 'Buster', breed: 'Africanis Mix', url: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&q=80&w=800' },
  { id: 2, name: 'Sasha', breed: 'German Shepherd', url: 'https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?auto=format&fit=crop&q=80&w=800' },
  { id: 3, name: 'Coco', breed: 'Dachshund', url: 'https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?auto=format&fit=crop&q=80&w=800' },
  { id: 4, name: 'Bruno', breed: 'Boerboel Mix', url: 'https://images.unsplash.com/photo-1541364983171-a8ba01d95cfc?auto=format&fit=crop&q=80&w=800' },
  { id: 5, name: 'Zola', breed: 'Staffie Cross', url: 'https://images.unsplash.com/photo-1544568100-847a948585b9?auto=format&fit=crop&q=80&w=800' }
];

const INITIAL_APPEALS: RescueAppeal[] = [
  {
    id: '1',
    dogName: 'Buddy',
    title: 'Buddy\'s Eye Surgery',
    description: 'Buddy was found with a severe eye infection. He needs a specialized surgery to save his sight and live a pain-free life.',
    mediaUrl: 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&q=80&w=800',
    mediaType: 'image',
    targetAmount: 2500,
    currentAmount: 1850,
    createdAt: Date.now() - 86400000
  },
  {
    id: '2',
    dogName: 'Daisy & Pups',
    title: 'Winter Shelter for New Litter',
    description: 'Daisy recently gave birth to 6 puppies. We need funds to build a warm, insulated shelter for them before the winter nights hit.',
    mediaUrl: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80&w=800',
    mediaType: 'image',
    targetAmount: 5000,
    currentAmount: 1200,
    createdAt: Date.now() - 172800000
  }
];

const Home: React.FC = () => {
  const [selectedTier, setSelectedTier] = useState<DonationTier | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'bank'>('online');
  const [isProcessing, setIsProcessing] = useState(false);
  const [appeals, setAppeals] = useState<RescueAppeal[]>([]);
  const [showUploadForm, setShowUploadForm] = useState(false);
  
  // Breed Identification State
  const [identifyingImage, setIdentifyingImage] = useState<string | null>(null);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [identifiedInfo, setIdentifiedInfo] = useState<DogInfo | null>(null);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const idFileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [newDogName, setNewDogName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetAmount, setNewTargetAmount] = useState('');
  const [newMedia, setNewMedia] = useState<{url: string, type: 'image' | 'video'} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('pawsitive_appeals_v2');
    if (saved) {
      try {
        setAppeals(JSON.parse(saved));
      } catch (e) {
        setAppeals(INITIAL_APPEALS);
      }
    } else {
      setAppeals(INITIAL_APPEALS);
    }
  }, []);

  useEffect(() => {
    if (appeals.length > 0) {
      localStorage.setItem('pawsitive_appeals_v2', JSON.stringify(appeals));
    }
  }, [appeals]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isVideo = file.type.startsWith('video/');
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewMedia({
          url: reader.result as string,
          type: isVideo ? 'video' : 'image'
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleIdFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setIdentifyingImage(base64);
        setIdentifiedInfo(null);
        identifyDogBreed(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const identifyDogBreed = async (base64Image: string) => {
    setIsIdentifying(true);
    try {
      const ai = new GoogleGenAI({ apiKey: (process.env as any).API_KEY });
      const imagePart = {
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Image.split(',')[1],
        },
      };

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            imagePart,
            { text: "Identify the breed of this dog. Provide the breed name, typical habits, and a brief care guide. Format your response as JSON with keys 'breed', 'habits', and 'careGuide'." }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              breed: { type: Type.STRING },
              habits: { type: Type.STRING },
              careGuide: { type: Type.STRING },
            },
            required: ["breed", "habits", "careGuide"]
          }
        }
      });

      const result = JSON.parse(response.text);
      setIdentifiedInfo(result);
      toast.success(`Identified as a ${result.breed}!`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to identify breed. Please try a clearer image.");
    } finally {
      setIsIdentifying(false);
    }
  };

  const getMoreDetails = async () => {
    if (!identifiedInfo) return;
    setIsFetchingMore(true);
    try {
      const ai = new GoogleGenAI({ apiKey: (process.env as any).API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Provide deep insights about the ${identifiedInfo.breed} dog breed. Include history, temperament, health considerations, and suitability for families. Format as concise bullet points.`,
      });

      setIdentifiedInfo(prev => prev ? { ...prev, moreDetails: response.text } : null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch more details.");
    } finally {
      setIsFetchingMore(false);
    }
  };

  const handleAddAppeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDogName || !newTitle || !newDescription || !newMedia || !newTargetAmount) {
      toast.error('Please fill in all fields including the dog\'s name and target amount.');
      return;
    }

    const target = parseFloat(newTargetAmount);
    if (isNaN(target) || target <= 0) {
      toast.error('Please enter a valid target amount.');
      return;
    }

    const appeal: RescueAppeal = {
      id: Date.now().toString(),
      dogName: newDogName,
      title: newTitle,
      description: newDescription,
      mediaUrl: newMedia.url,
      mediaType: newMedia.type,
      targetAmount: target,
      currentAmount: 0,
      createdAt: Date.now()
    };

    setAppeals([appeal, ...appeals]);
    setNewDogName('');
    setNewTitle('');
    setNewDescription('');
    setNewTargetAmount('');
    setNewMedia(null);
    setShowUploadForm(false);
    toast.success('Your rescue appeal has been added to the spotlight!');
  };

  const handleDeleteAppeal = (id: string) => {
    setAppeals(appeals.filter(a => a.id !== id));
    toast.success('Appeal removed.');
  };

  const handleDonate = () => {
    if (!selectedTier) {
      toast.error('Please select a donation amount first.');
      return;
    }

    setIsProcessing(true);
    toast.info(`Redirecting to PayFast to process your donation of R${selectedTier.amount}...`);
    
    setTimeout(() => {
      initiatePayFastPayment(
        selectedTier.amount, 
        `Donation: ${selectedTier.label}`, 
        `PAF-${Date.now()}`
      );
    }, 1500);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const calculateProgress = (current: number, target: number) => {
    return Math.min(Math.round((current / target) * 100), 100);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-orange-500 p-2 rounded-lg">
              <Dog className="text-white w-6 h-6" />
            </div>
            <span className="text-xl font-black text-slate-900 tracking-tight">Pawsitive Aid Fund</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#id-section" className="hover:text-orange-500 transition-colors">AI Identifier</a>
            <a href="#gallery-section" className="hover:text-orange-500 transition-colors">Rescue Spotlight</a>
            <a href="#assisted-section" className="hover:text-orange-500 transition-colors">Success Stories</a>
            <a href="#donate-section" className="hover:text-orange-500 transition-colors">Donate</a>
            <button 
              onClick={() => document.getElementById('donate-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-slate-900 text-white px-6 py-2.5 rounded-full hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
              Donate Now
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 px-6 bg-slate-50">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 px-4 py-1.5 rounded-full text-sm font-bold mb-6">
              <ShieldCheck className="w-4 h-4" />
              Empowering South African Rescues
            </div>
            <h1 className="text-5xl lg:text-7xl font-black text-slate-900 mb-6 leading-[1.1]">
              Every Dog Deserves a <span className="text-orange-500">Helping Paw.</span>
            </h1>
            <p className="text-lg text-slate-600 mb-8 max-w-lg leading-relaxed">
              Pawsitive Aid Fund is a locally-driven initiative connecting compassionate donors with animal shelters across South Africa. Together, we provide food, medicine, and love.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={() => document.getElementById('donate-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-orange-500 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-orange-600 transition-all shadow-xl shadow-orange-500/20"
              >
                Help a Pet Today
              </button>
              <button 
                onClick={() => document.getElementById('id-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-white border-2 border-slate-200 text-slate-900 px-8 py-4 rounded-2xl font-bold text-lg hover:border-slate-300 transition-all"
              >
                AI Breed ID
              </button>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -top-12 -left-12 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl" />
            <img 
              src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=800" 
              alt="Happy rescued dogs" 
              className="relative z-10 rounded-[2.5rem] shadow-2xl border-8 border-white object-cover aspect-video lg:aspect-square"
            />
          </div>
        </div>
      </section>

      {/* AI Identification Section */}
      <section id="id-section" className="py-24 px-6 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-orange-500 text-white px-4 py-1.5 rounded-full text-sm font-bold mb-6 uppercase tracking-widest">
                <Sparkles className="w-4 h-4" />
                Powered by Gemini AI
              </div>
              <h2 className="text-4xl lg:text-5xl font-black mb-6 leading-tight">
                Instantly Identify <span className="text-orange-500">Any Breed.</span>
              </h2>
              <p className="text-slate-400 text-lg mb-8 leading-relaxed">
                Found a stray or just curious about your new companion? Upload a photo or take a picture and our AI will identify the breed, its habits, and how to best care for it.
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-4">
                  <div className="bg-slate-800 p-2 rounded-lg mt-1"><Camera className="w-5 h-5 text-orange-500" /></div>
                  <div>
                    <h4 className="font-bold text-white">Snap or Upload</h4>
                    <p className="text-slate-500 text-sm">Clear photos work best for accurate results.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="bg-slate-800 p-2 rounded-lg mt-1"><Sparkles className="w-5 h-5 text-teal-500" /></div>
                  <div>
                    <h4 className="font-bold text-white">Instant Insights</h4>
                    <p className="text-slate-500 text-sm">Get breed, habits, and essential care guides.</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <input 
                  type="file" 
                  ref={idFileInputRef}
                  onChange={handleIdFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <button 
                  onClick={() => idFileInputRef.current?.click()}
                  className="bg-orange-500 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20"
                >
                  <Upload className="w-5 h-5" />
                  Upload Photo
                </button>
              </div>
            </div>

            <div className="relative">
              <div className="bg-slate-800 rounded-[2.5rem] p-4 min-h-[400px] border border-slate-700 overflow-hidden">
                {identifyingImage ? (
                  <div className="space-y-6">
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-700">
                      <img src={identifyingImage} className="w-full h-full object-cover" />
                      {isIdentifying && (
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                          <Loader2 className="w-10 h-10 animate-spin mb-4 text-orange-500" />
                          <p className="font-black text-xl animate-pulse">Analyzing companion...</p>
                        </div>
                      )}
                    </div>
                    
                    {identifiedInfo && (
                      <div className="px-4 pb-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-3xl font-black text-white">{identifiedInfo.breed}</h3>
                          <span className="bg-teal-500/20 text-teal-400 px-3 py-1 rounded-full text-xs font-bold uppercase">Confidence High</span>
                        </div>
                        
                        <div className="grid sm:grid-cols-2 gap-4 mb-6">
                          <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700/50">
                            <h4 className="text-orange-500 text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Dog className="w-3 h-3" /> Habits
                            </h4>
                            <p className="text-sm text-slate-300 leading-relaxed">{identifiedInfo.habits}</p>
                          </div>
                          <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700/50">
                            <h4 className="text-teal-500 text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Info className="w-3 h-3" /> Care Guide
                            </h4>
                            <p className="text-sm text-slate-300 leading-relaxed">{identifiedInfo.careGuide}</p>
                          </div>
                        </div>

                        {identifiedInfo.moreDetails ? (
                          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-700 prose prose-invert prose-sm max-w-none mb-6">
                            <h4 className="text-white font-black mb-4 flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-orange-500" /> Deep Breed Insights
                            </h4>
                            <div className="text-slate-400 whitespace-pre-wrap leading-relaxed">
                              {identifiedInfo.moreDetails}
                            </div>
                          </div>
                        ) : (
                          <button 
                            onClick={getMoreDetails}
                            disabled={isFetchingMore}
                            className="w-full py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border border-white/10"
                          >
                            {isFetchingMore ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <PlusCircle className="w-4 h-4" />
                                Get AI Deep Insights
                              </>
                            )}
                          </button>
                        )}
                        
                        <button 
                          onClick={() => setIdentifyingImage(null)}
                          className="mt-4 w-full text-slate-500 hover:text-white text-sm font-medium transition-colors"
                        >
                          Clear Result
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-[400px] flex flex-col items-center justify-center text-center p-12">
                    <div className="bg-slate-900 w-20 h-20 rounded-full flex items-center justify-center mb-6 border border-slate-700">
                      <ImageIcon className="w-8 h-8 text-slate-600" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">No Image Selected</h3>
                    <p className="text-slate-500 text-sm max-w-xs">
                      Upload or take a photo of a dog to start the identification process.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rescue Spotlight / Gallery Section */}
      <section id="gallery-section" className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
            <div className="max-w-2xl">
              <h2 className="text-4xl lg:text-5xl font-black text-slate-900 mb-4">Rescue Spotlight</h2>
              <p className="text-slate-500 text-lg">
                Follow the journey of our rescues. Each dog below has a specific need that requires your support.
              </p>
            </div>
            <button 
              onClick={() => setShowUploadForm(true)}
              className="bg-orange-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20"
            >
              <PlusCircle className="w-5 h-5" />
              Add New Appeal
            </button>
          </div>

          {/* Upload Form Modal */}
          {showUploadForm && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-sm">
              <div className="bg-white w-full max-w-xl rounded-3xl p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                <button 
                  onClick={() => setShowUploadForm(false)}
                  className="absolute top-6 right-6 p-2 bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
                <h3 className="text-2xl font-black text-slate-900 mb-2">Create Rescue Appeal</h3>
                <p className="text-slate-500 mb-6">Tell us about the dog and their specific donation need.</p>
                
                <form onSubmit={handleAddAppeal} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Dog's Name</label>
                      <input 
                        type="text"
                        value={newDogName}
                        onChange={(e) => setNewDogName(e.target.value)}
                        placeholder="e.g. Luna"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Target Amount (ZAR)</label>
                      <input 
                        type="number"
                        value={newTargetAmount}
                        onChange={(e) => setNewTargetAmount(e.target.value)}
                        placeholder="e.g. 5000"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Appeal Headline</label>
                    <input 
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Urgent Surgery Needed"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Detailed Reason for Donation</label>
                    <textarea 
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Explain exactly what the funds will be used for..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none h-32 resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Photo or Video</label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-orange-300 hover:bg-orange-50/30 transition-all"
                    >
                      <input 
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*,video/*"
                        className="hidden"
                      />
                      {newMedia ? (
                        <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                          {newMedia.type === 'image' ? (
                            <img src={newMedia.url} className="w-full h-full object-cover" />
                          ) : (
                            <video src={newMedia.url} className="w-full h-full object-cover" controls />
                          )}
                          <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setNewMedia(null); }}
                            className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-10 h-10 text-slate-300 mb-3" />
                          <p className="text-slate-500 text-sm font-medium">Click to upload media</p>
                          <p className="text-slate-400 text-xs mt-1">Images or Videos (Max 10MB)</p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button"
                      onClick={() => setShowUploadForm(false)}
                      className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-[2] py-4 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20"
                    >
                      Publish Appeal
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Appeals Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {appeals.map((appeal) => {
              const progress = calculateProgress(appeal.currentAmount, appeal.targetAmount);
              return (
                <div key={appeal.id} className="group flex flex-col bg-slate-50 rounded-[2.5rem] overflow-hidden border border-slate-100 transition-all hover:shadow-xl hover:-translate-y-1">
                  <div className="relative aspect-video overflow-hidden bg-slate-200">
                    {appeal.mediaType === 'image' ? (
                      <img src={appeal.mediaUrl} alt={appeal.dogName} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    ) : (
                      <video src={appeal.mediaUrl} className="w-full h-full object-cover" />
                    )}
                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="bg-orange-500/90 backdrop-blur px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
                        <Dog className="w-3 h-3" />
                        {appeal.dogName}
                      </span>
                    </div>
                    <button 
                      onClick={() => handleDeleteAppeal(appeal.id)}
                      className="absolute top-4 right-4 p-2 bg-red-500/10 text-red-600 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur hover:bg-red-500 hover:text-white rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="p-8 flex flex-col flex-1">
                    <div className="mb-6">
                      <h3 className="text-2xl font-black text-slate-900 mb-1">{appeal.title}</h3>
                      <div className="flex items-center gap-2 text-orange-600 font-bold text-sm mb-3">
                        <Target className="w-4 h-4" />
                        Target: R {appeal.targetAmount.toLocaleString()}
                      </div>
                      
                      {/* Progress Bar Container */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-end text-sm font-bold">
                          <span className="text-slate-900">R {appeal.currentAmount.toLocaleString()} raised</span>
                          <span className="text-orange-600">{progress}%</span>
                        </div>
                        <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-orange-500 transition-all duration-1000 ease-out"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex-1">
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Reason for donation</h4>
                      <p className="text-slate-600 leading-relaxed line-clamp-3 group-hover:line-clamp-none transition-all duration-300">
                        {appeal.description}
                      </p>
                    </div>

                    <div className="mt-8">
                      <button 
                        onClick={() => document.getElementById('donate-section')?.scrollIntoView({ behavior: 'smooth' })}
                        className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-orange-500 transition-all text-sm flex items-center justify-center gap-2"
                      >
                        Donate to {appeal.dogName}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {appeals.length === 0 && (
            <div className="text-center py-24 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
              <div className="bg-slate-100 p-4 rounded-full w-fit mx-auto mb-4">
                <Dog className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">No active spotlight appeals</h3>
              <p className="text-slate-500">Be the first to share a rescue story!</p>
            </div>
          )}
        </div>
      </section>

      {/* Assisted Dogs Marquee Section */}
      <section id="assisted-section" className="py-24 overflow-hidden bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6 mb-12">
          <div className="text-center">
            <h2 className="text-4xl lg:text-5xl font-black text-slate-900 mb-4">Success Stories</h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              Meet some of the wonderful companions who have already been assisted through your generous donations.
            </p>
          </div>
        </div>
        
        {/* Infinite Looping Marquee */}
        <div className="relative flex overflow-x-hidden group">
          <div className="animate-marquee whitespace-nowrap flex gap-6 py-4">
            {/* We duplicate the array to create a seamless infinite loop */}
            {[...ASSISTED_DOGS, ...ASSISTED_DOGS, ...ASSISTED_DOGS].map((dog, idx) => (
              <div key={`${dog.id}-${idx}`} className="relative w-80 h-[28rem] flex-shrink-0 rounded-[2.5rem] overflow-hidden shadow-xl transition-all duration-500 hover:scale-[1.02] hover:shadow-orange-500/10">
                <img src={dog.url} alt={dog.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent flex flex-col justify-end p-8">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-orange-500 p-1 rounded-full">
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-white font-black text-2xl tracking-tight">{dog.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-orange-400 text-xs font-black uppercase tracking-widest bg-orange-500/10 px-3 py-1 rounded-full border border-orange-500/20">Assisted</span>
                    <span className="text-slate-300 text-sm font-medium">{dog.breed}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="py-12 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="flex flex-col items-center text-center">
              <div className="text-3xl font-bold text-slate-900 mb-1">150+</div>
              <div className="text-sm text-slate-500 font-medium">Shelters Assisted</div>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-3xl font-bold text-slate-900 mb-1">R2.4M</div>
              <div className="text-sm text-slate-500 font-medium">Funds Raised</div>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-3xl font-bold text-slate-900 mb-1">12K+</div>
              <div className="text-sm text-slate-500 font-medium">Dogs Fed</div>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-3xl font-bold text-slate-900 mb-1">100%</div>
              <div className="text-sm text-slate-500 font-medium">Direct Impact</div>
            </div>
          </div>
        </div>
      </section>

      {/* Donation Section */}
      <section id="donate-section" className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-black text-slate-900 mb-4">Make a Donation</h2>
            <p className="text-slate-500 max-w-2xl mx-auto text-lg">
              Choose your contribution level and preferred South African payment method.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {DONATION_TIERS.map((tier) => (
              <DonationCard 
                key={tier.id} 
                tier={tier} 
                onSelect={setSelectedTier}
                isSelected={selectedTier?.id === tier.id}
              />
            ))}
          </div>

          <div className="max-w-2xl mx-auto bg-white p-8 md:p-12 rounded-[2.5rem] border border-slate-100 text-center shadow-2xl shadow-slate-200/50">
            <div className="mb-10">
              <span className="text-slate-500 block mb-2 font-black uppercase tracking-widest text-xs">Step 1: Choose Method</span>
              <div className="inline-flex p-1 bg-slate-100 rounded-2xl w-full max-w-md">
                <button 
                  onClick={() => setPaymentMethod('online')}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${paymentMethod === 'online' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Zap className="w-4 h-4" />
                  Instant Online
                </button>
                <button 
                  onClick={() => setPaymentMethod('bank')}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${paymentMethod === 'bank' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Building2 className="w-4 h-4" />
                  Bank Transfer
                </button>
              </div>
            </div>

            {paymentMethod === 'online' ? (
              <div className="animate-in fade-in duration-500">
                <div className="flex items-center justify-center gap-3 mb-6">
                  <CreditCard className="text-slate-400" />
                  <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">Secure South African Gateway</span>
                </div>
                <div className="mb-8">
                  <span className="text-slate-500 block mb-2 font-medium">Instant Payment via:</span>
                  <div className="flex flex-wrap items-center justify-center gap-6 text-slate-400">
                    <div className="flex flex-col items-center gap-1">
                      <Zap className="w-6 h-6 text-teal-500" />
                      <span className="text-[10px] font-black uppercase tracking-tighter">Instant EFT</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <CreditCard className="w-6 h-6 text-blue-500" />
                      <span className="text-[10px] font-black uppercase tracking-tighter">Debit/Credit</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Ticket className="w-6 h-6 text-orange-500" />
                      <span className="text-[10px] font-black uppercase tracking-tighter">Vouchers</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Landmark className="w-6 h-6 text-purple-500" />
                      <span className="text-[10px] font-black uppercase tracking-tighter">Capitec Pay</span>
                    </div>
                  </div>
                </div>
                <div className="mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                   <div className="text-5xl font-black text-slate-900">
                    R {selectedTier ? selectedTier.amount : '0.00'}
                  </div>
                  <p className="text-slate-400 text-xs mt-2 font-bold uppercase">Ready to contribute</p>
                </div>
                <button 
                  disabled={isProcessing || !selectedTier}
                  onClick={handleDonate}
                  className={`w-full py-5 rounded-2xl font-black text-xl transition-all shadow-xl ${
                    selectedTier 
                    ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-orange-500/20 active:scale-[0.98]' 
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isProcessing ? 'Connecting Gateway...' : 'Pay with PayFast'}
                </button>
                <p className="mt-4 text-xs text-slate-400 font-medium">
                  Instant EFT, Credit Card, and OTT/1Voucher supported via PayFast.
                </p>
              </div>
            ) : (
              <div className="animate-in slide-in-from-bottom-4 duration-500 text-left bg-slate-50 p-8 rounded-[2rem] border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                  <Landmark className="text-orange-500 w-6 h-6" />
                  <h3 className="text-xl font-black text-slate-900">Manual EFT Details</h3>
                </div>
                <p className="text-sm text-slate-600 mb-8">
                  Please use your unique reference number below so we can track your impact. Transfers between major SA banks are usually instant.
                </p>
                
                <div className="space-y-4 mb-8">
                  {[
                    { label: 'Account Name', value: BANK_DETAILS.account_name },
                    { label: 'Bank', value: BANK_DETAILS.bank },
                    { label: 'Account Number', value: BANK_DETAILS.account_number },
                    { label: 'Branch Code', value: BANK_DETAILS.branch_code },
                    { label: 'Account Type', value: BANK_DETAILS.account_type },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between items-center py-2 border-b border-slate-200/50 group">
                      <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{item.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-900 font-bold">{item.value}</span>
                        <button 
                          onClick={() => copyToClipboard(item.value, item.label)}
                          className="p-1.5 text-slate-300 hover:text-orange-500 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-4 px-4 bg-orange-100 rounded-xl mt-4 border border-orange-200">
                    <span className="text-xs font-black text-orange-700 uppercase tracking-widest">Payment Reference</span>
                    <div className="flex items-center gap-2">
                      <span className="text-orange-900 font-black text-lg">{BANK_DETAILS.reference_prefix}{Date.now().toString().slice(-6)}</span>
                      <button 
                        onClick={() => copyToClipboard(`${BANK_DETAILS.reference_prefix}${Date.now().toString().slice(-6)}`, 'Reference')}
                        className="p-1.5 text-orange-400 hover:text-orange-600 transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-center">
                   <p className="text-xs text-slate-400 font-medium">
                    Once payment is made, funds will be allocated to our rescues within 24-48 hours.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mission Section (Moved to Bottom) */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl lg:text-5xl font-black text-slate-900 mb-6">Our Mission</h2>
              <p className="text-slate-600 text-lg leading-relaxed mb-8">
                We are dedicated to rescuing, rehabilitating, and rehoming dogs in need. Our comprehensive approach includes providing emergency medical care, nutritious food, safe shelter, behavioral training, and finding loving forever homes.
              </p>
              <div className="grid grid-cols-2 gap-6">
                <div className="flex items-center gap-4">
                  <div className="bg-orange-100 p-3 rounded-2xl">
                    <Activity className="w-6 h-6 text-orange-600" />
                  </div>
                  <span className="font-bold text-slate-900">Medical Care</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="bg-teal-100 p-3 rounded-2xl">
                    <HomeIcon className="w-6 h-6 text-teal-600" />
                  </div>
                  <span className="font-bold text-slate-900">Safe Shelter</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="bg-blue-100 p-3 rounded-2xl">
                    <Utensils className="w-6 h-6 text-blue-600" />
                  </div>
                  <span className="font-bold text-slate-900">Food & Care</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="bg-purple-100 p-3 rounded-2xl">
                    <Award className="w-6 h-6 text-purple-600" />
                  </div>
                  <span className="font-bold text-slate-900">Training</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=80&w=800" 
                alt="Rescue dog getting care" 
                className="rounded-[3rem] shadow-2xl w-full aspect-square object-cover"
              />
              <div className="absolute -bottom-6 -left-6 bg-slate-900 text-white p-8 rounded-[2rem] shadow-xl max-w-xs">
                <p className="text-sm font-medium italic opacity-80">"Saving one dog will not change the world, but surely for that one dog, the world will change forever."</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-20 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div>
            <div className="flex items-center gap-2 mb-6">
              <div className="bg-orange-500 p-2 rounded-lg">
                <Dog className="text-white w-6 h-6" />
              </div>
              <span className="text-xl font-black text-white">Pawsitive Aid Fund</span>
            </div>
            <p className="text-slate-400 leading-relaxed mb-6">
              A registered non-profit initiative dedicated to supporting animal welfare organizations across the South African landscape.
            </p>
            <div className="flex gap-4">
              <a href="#" className="p-2 bg-slate-800 rounded-lg hover:bg-orange-500 transition-colors"><Facebook className="w-5 h-5" /></a>
              <a href="#" className="p-2 bg-slate-800 rounded-lg hover:bg-orange-500 transition-colors"><Twitter className="w-5 h-5" /></a>
              <a href="#" className="p-2 bg-slate-800 rounded-lg hover:bg-orange-500 transition-colors"><Instagram className="w-5 h-5" /></a>
            </div>
          </div>
          
          <div>
            <h4 className="text-white font-bold mb-6 text-lg">Our Impact</h4>
            <ul className="space-y-4">
              <li><a href="#" className="hover:text-orange-500 transition-colors">Rescue Partners</a></li>
              <li><a href="#" className="hover:text-orange-500 transition-colors">Vetting Process</a></li>
              <li><a href="#" className="hover:text-orange-500 transition-colors">Financial Transparency</a></li>
              <li><a href="#" className="hover:text-orange-500 transition-colors">Volunteering</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6 text-lg">Support</h4>
            <ul className="space-y-4">
              <li><a href="#" className="hover:text-orange-500 transition-colors">Donate Kibble</a></li>
              <li><a href="#" className="hover:text-orange-500 transition-colors">Medical Fund</a></li>
              <li><a href="#" className="hover:text-orange-500 transition-colors">Help Shelters</a></li>
              <li><a href="#" className="hover:text-orange-500 transition-colors">Tax Certificates</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6 text-lg">Contact Us</h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-orange-500 flex-shrink-0" />
                <span>Bloemfontein, Free State</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-orange-500 flex-shrink-0" />
                <span>051 186 8946</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-orange-500 flex-shrink-0" />
                <span>pawsitiveaidfund@outlook.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-10 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} Pawsitive Aid Fund NPO. All rights reserved. 
            Proudly South African 🇿🇦
          </p>
          <div className="flex gap-8 text-sm font-medium">
            <a href="#" className="hover:text-white">Privacy Policy</a>
            <a href="#" className="hover:text-white">Terms of Use</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
