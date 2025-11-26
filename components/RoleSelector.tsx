import React from 'react';
import { Role, ROLE_LABELS } from '../types';
import { Code2, Palette, Briefcase, Users, LayoutGrid } from 'lucide-react';
import { audioService } from '../services/audioService';

interface RoleSelectorProps {
  onSelect: (role: Role) => void;
}

export const RoleSelector: React.FC<RoleSelectorProps> = ({ onSelect }) => {
  const roles = [
    { id: Role.PROGRAMMER, icon: Code2, label: ROLE_LABELS[Role.PROGRAMMER], desc: "代码、Bug、咖啡与脱发" },
    { id: Role.PRODUCT_MANAGER, icon: LayoutGrid, label: ROLE_LABELS[Role.PRODUCT_MANAGER], desc: "需求、排期、画饼与背锅" },
    { id: Role.DESIGNER, icon: Palette, label: ROLE_LABELS[Role.DESIGNER], desc: "像素眼、五彩斑斓的黑" },
    { id: Role.SALES, icon: Briefcase, label: ROLE_LABELS[Role.SALES], desc: "客户、业绩、酒局与话术" },
    { id: Role.GENERAL, icon: Users, label: ROLE_LABELS[Role.GENERAL], desc: "通用职场生存法则" },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto fade-in">
      <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">选择你的战场</h2>
      <p className="text-center text-slate-500 mb-8">不同的职业，面临不同的修罗场</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <button
            key={role.id}
            onClick={() => {
              audioService.playClick();
              onSelect(role.id);
            }}
            onMouseEnter={() => audioService.playHover()}
            className="group relative bg-white p-6 rounded-2xl border-2 border-slate-100 hover:border-indigo-600 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 text-left flex flex-col items-start overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-500">
               <role.icon size={80} />
            </div>
            
            <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors mb-4">
              <role.icon size={24} />
            </div>
            
            <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors mb-1">
              {role.label}
            </h3>
            <p className="text-sm text-slate-400 group-hover:text-slate-600">
              {role.desc}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};