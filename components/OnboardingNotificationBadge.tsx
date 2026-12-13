'use client';
import { useState, useEffect, useRef } from 'react';
import { Bell, X, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface NotificationItem {
  type: 'company' | 'proposal' | 'notifications' | 'pricing' | 'documents' | 'suppliers';
  label: string;
  description: string;
  completed: boolean;
  required: boolean;
}

interface OnboardingNotificationBadgeProps {
  userId: string;
  onOpenOnboarding: (step?: string) => void;
  onGoToSettings: (tab: string) => void;
}

export default function OnboardingNotificationBadge({
  userId,
  onOpenOnboarding,
  onGoToSettings
}: OnboardingNotificationBadgeProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (userId) {
      loadOnboardingStatus();
    }
  }, [userId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const loadOnboardingStatus = async () => {
    setLoading(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!profile) return;

      // Check notification preferences
      const { data: notifPrefs } = await supabase
        .from('notification_preferences')
        .select('id')
        .eq('user_id', userId)
        .single();

      // Check employees
      const { data: employees } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', userId);

      // Check pricing items
      const { data: pricingItems } = await supabase
        .from('pricing_items')
        .select('id')
        .eq('user_id', userId);

      // Check company documents
      const { data: docs } = await supabase
        .from('company_documents')
        .select('id')
        .eq('user_id', userId);

      const statusItems: NotificationItem[] = [
        {
          type: 'company',
          label: 'Company Information',
          description: 'Add your company details and logo',
          completed: !!(profile.company_name && profile.company_email),
          required: true
        },
        {
          type: 'proposal',
          label: 'Proposal Settings',
          description: 'Configure proposal templates',
          completed: !!profile.proposal_length,
          required: true
        },
        {
          type: 'notifications',
          label: 'Tender Notifications',
          description: 'Set up tender alerts',
          completed: !!notifPrefs,
          required: true
        },
        {
          type: 'pricing',
          label: 'Pricing Catalogue',
          description: 'Add pricing items for quotes',
          completed: (pricingItems?.length || 0) > 0,
          required: false
        },
        {
          type: 'documents',
          label: 'Company Documents',
          description: 'Upload certificates and licenses',
          completed: (docs?.length || 0) > 0,
          required: false
        },
        {
          type: 'suppliers',
          label: 'Supplier Settings',
          description: 'Configure supplier network',
          completed: profile.show_as_supplier !== null,
          required: false
        }
      ];

      setItems(statusItems);
    } catch (error) {
      console.error('Error loading onboarding status:', error);
    } finally {
      setLoading(false);
    }
  };

  const incompleteCount = items.filter(item => !item.completed).length;
  const incompleteRequired = items.filter(item => !item.completed && item.required).length;

  if (loading || incompleteCount === 0) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell icon with badge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
        title="Setup notifications"
      >
        <Bell className="w-5 h-5" />
        {incompleteCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {incompleteCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50 animate-scale-in">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base">Setup Progress</h3>
                <p className="text-xs text-blue-100 mt-1">
                  {incompleteRequired > 0 ? (
                    <span className="font-medium">{incompleteRequired} required item{incompleteRequired !== 1 ? 's' : ''} remaining</span>
                  ) : (
                    <span>{incompleteCount} optional item{incompleteCount !== 1 ? 's' : ''} remaining</span>
                  )}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-white/20 rounded transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="mt-3 bg-white/20 rounded-full h-2 overflow-hidden">
              <div
                className="bg-white h-full transition-all duration-500"
                style={{ width: `${((items.length - incompleteCount) / items.length) * 100}%` }}
              />
            </div>
            <div className="text-xs text-blue-100 mt-1 text-right">
              {items.length - incompleteCount} of {items.length} completed
            </div>
          </div>

          {/* Items list */}
          <div className="max-h-96 overflow-y-auto p-2">
            {items.map((item, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setIsOpen(false);
                  if (['company', 'proposal', 'notifications'].includes(item.type)) {
                    onOpenOnboarding(item.type);
                  } else {
                    onGoToSettings(item.type);
                  }
                }}
                className={`w-full flex items-start gap-3 p-3 rounded-lg transition mb-1 ${
                  item.completed
                    ? 'bg-green-50 hover:bg-green-100 border border-green-200'
                    : 'bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300'
                } group`}
              >
                <div className="mt-0.5">
                  {item.completed ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className={`w-5 h-5 ${item.required ? 'text-red-500' : 'text-amber-500'}`} />
                  )}
                </div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${
                      item.completed ? 'text-green-900' : 'text-gray-900'
                    }`}>
                      {item.label}
                    </span>
                    {item.required && !item.completed && (
                      <span className="text-[10px] font-bold text-red-600 bg-red-100 px-1.5 py-0.5 rounded">
                        REQUIRED
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-0.5 ${
                    item.completed ? 'text-green-700' : 'text-gray-600'
                  }`}>
                    {item.description}
                  </p>
                </div>
                {!item.completed && (
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 mt-0.5" />
                )}
              </button>
            ))}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 p-3 border-t border-gray-200">
            <button
              onClick={() => {
                setIsOpen(false);
                onGoToSettings('company');
              }}
              className="w-full px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-sm font-medium rounded-lg transition"
            >
              Go to Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
