
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { XCircle, ArrowLeft } from 'lucide-react';

const Cancel: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-[3rem] p-12 text-center shadow-2xl shadow-slate-200">
        <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-8">
          <XCircle className="w-12 h-12 text-red-600" />
        </div>
        <h1 className="text-4xl font-black text-slate-900 mb-4">Payment Cancelled</h1>
        <p className="text-slate-500 text-lg mb-8 leading-relaxed">
          The donation process was interrupted. No funds were taken from your account. If you experienced any issues, please contact us.
        </p>
        <button 
          onClick={() => navigate('/')}
          className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
          Return to Website
        </button>
      </div>
    </div>
  );
};

export default Cancel;
