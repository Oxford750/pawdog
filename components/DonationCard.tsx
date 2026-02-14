
import React from 'react';
import { Heart, ArrowRight } from 'lucide-react';
import { DonationTier } from '../types';

interface DonationCardProps {
  tier: DonationTier;
  onSelect: (tier: DonationTier) => void;
  isSelected: boolean;
}

const DonationCard: React.FC<DonationCardProps> = ({ tier, onSelect, isSelected }) => {
  return (
    <div 
      onClick={() => onSelect(tier)}
      className={`relative cursor-pointer transition-all duration-300 p-6 rounded-2xl border-2 ${
        isSelected 
          ? 'border-orange-500 bg-orange-50 ring-4 ring-orange-500/10' 
          : 'border-slate-200 bg-white hover:border-orange-200'
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`p-2 rounded-lg ${isSelected ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
          <Heart className="w-6 h-6" />
        </div>
        <div className="text-right">
          <span className="text-sm font-medium text-slate-400 uppercase tracking-wider">Rand (ZAR)</span>
          <p className="text-3xl font-bold text-slate-900">R {tier.amount}</p>
        </div>
      </div>
      
      <h3 className="text-xl font-bold text-slate-900 mb-2">{tier.label}</h3>
      <p className="text-slate-600 text-sm mb-6 leading-relaxed">
        {tier.description}
      </p>

      <div className={`flex items-center gap-2 font-semibold transition-colors ${isSelected ? 'text-orange-600' : 'text-slate-400'}`}>
        <span>Select amount</span>
        <ArrowRight className="w-4 h-4" />
      </div>
    </div>
  );
};

export default DonationCard;
