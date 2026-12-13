'use client';
import { useState, useEffect } from 'react';
import { X, AlertCircle, ChevronRight } from 'lucide-react';

interface OnboardingReminderProps {
  incompleteItems: {
    type: 'company' | 'proposal' | 'notifications' | 'pricing' | 'documents' | 'suppliers';
    label: string;
  }[];
  onDismiss: () => void;
  onOpenOnboarding: (step?: string) => void;
  onGoToSettings: (tab: string) => void;
}

export default function OnboardingReminderModal({
  incompleteItems,
  onDismiss,
  onOpenOnboarding,
  onGoToSettings
}: OnboardingReminderProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    // Show after 5 seconds
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible || incompleteItems.length === 0) return null;

  if (isMinimized) {
    return (
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsMinimized(false)}
          className="group relative bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white p-4 rounded-full shadow-lg transition-all duration-300 hover:scale-110"
        >
          <div className="relative">
            <AlertCircle className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
              {incompleteItems.length}
            </span>
          </div>
          <div className="absolute bottom-full right-0 mb-2 w-48 bg-gray-900 text-white text-xs py-2 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Complete your profile setup
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 w-96 animate-slide-in-right">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base">Complete Your Setup</h3>
                <p className="text-xs text-blue-100 mt-1">
                  {incompleteItems.length} item{incompleteItems.length !== 1 ? 's' : ''} remaining
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(true)}
                className="p-1 hover:bg-white/20 rounded transition"
                title="Minimize"
              >
                <span className="text-lg">−</span>
              </button>
              <button
                onClick={onDismiss}
                className="p-1 hover:bg-white/20 rounded transition"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 max-h-80 overflow-y-auto">
          <p className="text-sm text-gray-600 mb-4">
            To get the most out of PryroTender, please complete these sections:
          </p>

          <div className="space-y-2">
            {incompleteItems.map((item, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (['company', 'proposal', 'notifications'].includes(item.type)) {
                    onOpenOnboarding(item.type);
                  } else {
                    onGoToSettings(item.type);
                  }
                }}
                className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded-lg transition group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-sm font-medium text-gray-800 group-hover:text-blue-700">
                    {item.label}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
              </button>
            ))}
          </div>

          {/* Quick actions */}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onGoToSettings('company')}
                className="px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg transition"
              >
                Go to Settings
              </button>
              <button
                onClick={onDismiss}
                className="px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg transition"
              >
                Remind Me Later
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-4 py-3 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            💡 Complete your profile to generate better proposals
          </p>
        </div>
      </div>
    </div>
  );
}
