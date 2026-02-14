
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Heart, ArrowLeft } from 'lucide-react';

const Success: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-[3rem] p-12 text-center shadow-2xl shadow-slate-200">
        <div className="w-24 h-24 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-8">
          <CheckCircle2 className="w-12 h-12 text-teal-600" />
        </div>
        <h1 className="text-4xl font-black text-slate-900 mb-4">Wagging Tails!</h1>
        <p className="text-slate-500 text-lg mb-8 leading-relaxed">
          Your donation was successful. You've just made a real difference in the life of a South African rescue dog.
        </p>
        <div className="flex flex-col gap-4">
          <button 
            onClick={() => navigate('/')}
            className="bg-orange-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-orange-600 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          <div className="flex items-center justify-center gap-2 text-orange-500 font-bold">
            <Heart className="w-4 h-4 fill-current" />
            <span>Thank you from all of us</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Success;
