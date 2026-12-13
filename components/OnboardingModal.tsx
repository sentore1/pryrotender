'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { X, Check, ChevronRight, Building2, FileText, Bell, Mail, Briefcase, DollarSign, Users, FileCheck } from 'lucide-react';

type OnboardingStep = 
  | 'company'
  | 'proposal'
  | 'notifications'
  | 'email'
  | 'sidebar'
  | 'employees'
  | 'pricing'
  | 'suppliers'
  | 'documents';

interface OnboardingProgress {
  company_completed: boolean;
  proposal_completed: boolean;
  notifications_completed: boolean;
  email_completed: boolean;
  sidebar_completed: boolean;
  employees_completed: boolean;
  pricing_completed: boolean;
  suppliers_completed: boolean;
  documents_completed: boolean;
  onboarding_dismissed: boolean;
}

interface OnboardingModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  initialStep?: OnboardingStep;
}

const CATEGORIES = ['IT & Technology', 'Construction', 'Medical', 'Consultancy', 'Goods & Supply', 'Services'];

const stepConfig: Record<OnboardingStep, {
  title: string;
  icon: React.ReactNode;
  description: string;
  required: boolean;
  field: keyof OnboardingProgress;
}> = {
  company: {
    title: 'Company Information',
    icon: <Building2 className="w-5 h-5" />,
    description: 'Set up your company profile to personalize proposals',
    required: true,
    field: 'company_completed'
  },
  proposal: {
    title: 'Proposal Settings',
    icon: <FileText className="w-5 h-5" />,
    description: 'Configure proposal templates and branding',
    required: true,
    field: 'proposal_completed'
  },
  notifications: {
    title: 'Notifications',
    icon: <Bell className="w-5 h-5" />,
    description: 'Set up tender alerts and notifications',
    required: true,
    field: 'notifications_completed'
  },
  email: {
    title: 'Email Settings',
    icon: <Mail className="w-5 h-5" />,
    description: 'Configure email sending for quotes and proposals',
    required: false,
    field: 'email_completed'
  },
  sidebar: {
    title: 'Categories',
    icon: <Briefcase className="w-5 h-5" />,
    description: 'Choose tender categories you\'re interested in',
    required: false,
    field: 'sidebar_completed'
  },
  employees: {
    title: 'Employees',
    icon: <Users className="w-5 h-5" />,
    description: 'Add your team members and their CVs',
    required: false,
    field: 'employees_completed'
  },
  pricing: {
    title: 'Pricing Catalogue',
    icon: <DollarSign className="w-5 h-5" />,
    description: 'Set up your pricing items for faster proposals',
    required: false,
    field: 'pricing_completed'
  },
  suppliers: {
    title: 'Suppliers',
    icon: <Building2 className="w-5 h-5" />,
    description: 'Configure supplier settings for quote requests',
    required: false,
    field: 'suppliers_completed'
  },
  documents: {
    title: 'Documents',
    icon: <FileCheck className="w-5 h-5" />,
    description: 'Upload company certificates and documents',
    required: false,
    field: 'documents_completed'
  }
};

export default function OnboardingModal({ userId, isOpen, onClose, initialStep }: OnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(initialStep || 'company');
  const [progress, setProgress] = useState<OnboardingProgress>({
    company_completed: false,
    proposal_completed: false,
    notifications_completed: false,
    email_completed: false,
    sidebar_completed: false,
    employees_completed: false,
    pricing_completed: false,
    suppliers_completed: false,
    documents_completed: false,
    onboarding_dismissed: false
  });
  const [loading, setLoading] = useState(true);

  // Form states
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');

  const [proposalLength, setProposalLength] = useState<'1' | '10' | '20'>('10');
  const [headerText, setHeaderText] = useState('');

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationFrequency, setNotificationFrequency] = useState<'daily' | 'weekly'>('daily');
  const [notificationEmail, setNotificationEmail] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const [emailProvider, setEmailProvider] = useState<'gmail' | 'smtp'>('gmail');
  const [senderName, setSenderName] = useState('');

  const [saving, setSaving] = useState(false);

  const steps: OnboardingStep[] = ['company', 'proposal', 'notifications', 'email', 'sidebar', 'employees', 'pricing', 'suppliers', 'documents'];

  useEffect(() => {
    if (isOpen && userId) {
      loadProgress();
    }
  }, [isOpen, userId]);

  const loadProgress = async () => {
    setLoading(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profile) {
        // Check completeness for each step
        const newProgress: OnboardingProgress = {
          company_completed: !!(profile.company_name && profile.company_email),
          proposal_completed: !!profile.proposal_length,
          notifications_completed: false, // Will check notification_preferences table
          email_completed: !!(profile.email_provider && profile.sender_name),
          sidebar_completed: !!(profile.sidebar_items && profile.sidebar_items.length > 0),
          employees_completed: false, // Will check employees table
          pricing_completed: false, // Will check pricing_items table
          suppliers_completed: !!(profile.show_as_supplier !== null),
          documents_completed: false, // Will check company_documents table
          onboarding_dismissed: profile.onboarding_dismissed || false
        };

        // Load form data
        setCompanyName(profile.company_name || '');
        setCompanyAddress(profile.company_address || '');
        setCompanyPhone(profile.company_phone || '');
        setCompanyEmail(profile.company_email || '');
        setCompanyWebsite(profile.company_website || '');
        setProposalLength(profile.proposal_length || '10');
        setHeaderText(profile.header_text || '');
        setEmailProvider(profile.email_provider || 'gmail');
        setSenderName(profile.sender_name || profile.company_name || '');

        // Check notification preferences
        const { data: notifPrefs } = await supabase
          .from('notification_preferences')
          .select('*')
          .eq('user_id', userId)
          .single();
        
        if (notifPrefs) {
          newProgress.notifications_completed = true;
          setNotificationsEnabled(notifPrefs.enabled !== false);
          setNotificationFrequency(notifPrefs.frequency || 'daily');
          setNotificationEmail(notifPrefs.notification_email || profile.email || '');
          setSelectedCategories(notifPrefs.categories || []);
        } else {
          setNotificationsEnabled(true);
          setNotificationFrequency('daily');
          setNotificationEmail(profile.email || '');
          setSelectedCategories([]);
        }

        // Check employees
        const { data: employees } = await supabase
          .from('employees')
          .select('id')
          .eq('user_id', userId);
        newProgress.employees_completed = (employees?.length || 0) > 0;

        // Check pricing items
        const { data: pricingItems } = await supabase
          .from('pricing_items')
          .select('id')
          .eq('user_id', userId);
        newProgress.pricing_completed = (pricingItems?.length || 0) > 0;

        // Check company documents
        const { data: docs } = await supabase
          .from('company_documents')
          .select('id')
          .eq('user_id', userId);
        newProgress.documents_completed = (docs?.length || 0) > 0;

        setProgress(newProgress);
      }
    } catch (error) {
      console.error('Error loading onboarding progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveStep = async () => {
    if (!userId) return;
    setSaving(true);

    try {
      let updateData: any = {};

      switch (currentStep) {
        case 'company':
          updateData = {
            company_name: companyName,
            company_address: companyAddress,
            company_phone: companyPhone,
            company_email: companyEmail,
            company_website: companyWebsite
          };
          break;

        case 'proposal':
          updateData = {
            proposal_length: proposalLength,
            header_text: headerText
          };
          break;

        case 'notifications':
          // Save to notification_preferences table
          const { data: existingNotif } = await supabase
            .from('notification_preferences')
            .select('id')
            .eq('user_id', userId)
            .single();

          if (existingNotif) {
            await supabase
              .from('notification_preferences')
              .update({
                enabled: notificationsEnabled,
                frequency: notificationFrequency,
                notification_email: notificationEmail,
                categories: selectedCategories
              })
              .eq('user_id', userId);
          } else {
            await supabase
              .from('notification_preferences')
              .insert({
                user_id: userId,
                enabled: notificationsEnabled,
                frequency: notificationFrequency,
                notification_email: notificationEmail,
                categories: selectedCategories,
                keywords: []
              });
          }
          break;

        case 'email':
          updateData = {
            email_provider: emailProvider,
            sender_name: senderName
          };
          break;

        case 'sidebar':
          // Will be handled in settings page - just mark as completed
          break;
      }

      if (Object.keys(updateData).length > 0) {
        await supabase
          .from('profiles')
          .update(updateData)
          .eq('id', userId);
      }

      // Update progress
      setProgress(prev => ({
        ...prev,
        [stepConfig[currentStep].field]: true
      }));

      // Move to next incomplete step or close
      const currentIndex = steps.indexOf(currentStep);
      const nextStep = steps.slice(currentIndex + 1).find(step => !progress[stepConfig[step].field]);
      
      if (nextStep) {
        setCurrentStep(nextStep);
      } else {
        // Mark onboarding as completed
        await supabase
          .from('profiles')
          .update({ onboarding_completed: true })
          .eq('id', userId);
        onClose();
      }
    } catch (error) {
      console.error('Error saving step:', error);
    } finally {
      setSaving(false);
    }
  };

  const skipStep = () => {
    const currentIndex = steps.indexOf(currentStep);
    const nextStep = steps[currentIndex + 1];
    if (nextStep) {
      setCurrentStep(nextStep);
    } else {
      onClose();
    }
  };

  const goToSettings = (tab: string) => {
    window.location.href = `/settings?tab=${tab}`;
  };

  if (!isOpen) return null;

  const currentStepIndex = steps.indexOf(currentStep);
  const progressPercentage = ((currentStepIndex + 1) / steps.length) * 100;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Welcome to PryroTender! 🎉</h2>
              <p className="text-sm text-gray-600 mt-1">Let's get your account set up in a few quick steps</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
          
          {/* Progress bar */}
          <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>Step {currentStepIndex + 1} of {steps.length}</span>
            <span>{Math.round(progressPercentage)}% complete</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-2xl mx-auto">
            {/* Step navigation */}
            <div className="grid grid-cols-3 gap-3 mb-8">
              {steps.map((step, idx) => {
                const config = stepConfig[step];
                const isCompleted = progress[config.field];
                const isCurrent = step === currentStep;
                const isPast = idx < currentStepIndex;

                return (
                  <button
                    key={step}
                    onClick={() => setCurrentStep(step)}
                    className={`p-3 rounded-lg border-2 transition text-left ${
                      isCurrent
                        ? 'border-blue-500 bg-blue-50'
                        : isCompleted
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`${isCurrent ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                        {config.icon}
                      </div>
                      {isCompleted && (
                        <Check className="w-4 h-4 text-green-600 ml-auto" />
                      )}
                    </div>
                    <div className={`text-xs font-medium ${isCurrent ? 'text-blue-900' : isCompleted ? 'text-green-900' : 'text-gray-700'}`}>
                      {config.title}
                    </div>
                    {!config.required && (
                      <div className="text-[10px] text-gray-500 mt-1">Optional</div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Step content */}
            <div className="bg-gradient-to-br from-gray-50 to-blue-50/30 rounded-xl p-6 border border-gray-200">
              <div className="flex items-start gap-3 mb-6">
                <div className="p-3 bg-blue-100 rounded-lg text-blue-600">
                  {stepConfig[currentStep].icon}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{stepConfig[currentStep].title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{stepConfig[currentStep].description}</p>
                </div>
              </div>

              {/* Company Step */}
              {currentStep === 'company' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Your Company Ltd."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Company Address</label>
                    <input
                      type="text"
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="KG 123 St, Kigali"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                      <input
                        type="tel"
                        value={companyPhone}
                        onChange={(e) => setCompanyPhone(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="+250 788 000 000"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                      <input
                        type="email"
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="info@company.com"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                    <input
                      type="url"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://company.com"
                    />
                  </div>
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      💡 <strong>Tip:</strong> You can upload your logo and add more details in the settings page later.
                    </p>
                  </div>
                </div>
              )}

              {/* Proposal Step */}
              {currentStep === 'proposal' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Proposal Length</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: '1', label: 'Brief', desc: '1 page summary' },
                        { value: '10', label: 'Standard', desc: '5-10 pages' },
                        { value: '20', label: 'Detailed', desc: '15-20 pages' }
                      ].map((option) => (
                        <button
                          key={option.value}
                          onClick={() => setProposalLength(option.value as any)}
                          className={`p-4 border-2 rounded-lg text-left transition ${
                            proposalLength === option.value
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="font-medium text-gray-900">{option.label}</div>
                          <div className="text-xs text-gray-600 mt-1">{option.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Header Text (Optional)</label>
                    <input
                      type="text"
                      value={headerText}
                      onChange={(e) => setHeaderText(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="E.g., Technical Proposal"
                    />
                    <p className="text-xs text-gray-500 mt-1">This text will appear in your proposal headers</p>
                  </div>
                  <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                    <p className="text-sm text-purple-800">
                      💡 <strong>Tip:</strong> You can customize colors, templates, and branding in settings → Proposal tab.
                    </p>
                  </div>
                </div>
              )}

              {/* Notifications Step */}
              {currentStep === 'notifications' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={notificationsEnabled}
                      onChange={(e) => setNotificationsEnabled(e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <label className="text-sm font-medium text-gray-700">Enable tender notifications</label>
                  </div>

                  {notificationsEnabled && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Notification Frequency</label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { value: 'daily', label: 'Daily', desc: 'Get updates every day' },
                            { value: 'weekly', label: 'Weekly', desc: 'Weekly digest' }
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() => setNotificationFrequency(option.value as any)}
                              className={`p-4 border-2 rounded-lg text-left transition ${
                                notificationFrequency === option.value
                                  ? 'border-blue-500 bg-blue-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              <div className="font-medium text-gray-900">{option.label}</div>
                              <div className="text-xs text-gray-600 mt-1">{option.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Notification Email</label>
                        <input
                          type="email"
                          value={notificationEmail}
                          onChange={(e) => setNotificationEmail(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="notifications@company.com"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Interested Categories</label>
                        <div className="grid grid-cols-2 gap-2">
                          {CATEGORIES.map((cat) => (
                            <label
                              key={cat}
                              className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={selectedCategories.includes(cat)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedCategories([...selectedCategories, cat]);
                                  } else {
                                    setSelectedCategories(selectedCategories.filter(c => c !== cat));
                                  }
                                }}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">{cat}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Email Step */}
              {currentStep === 'email' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email Provider</label>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { value: 'gmail', label: 'Gmail', desc: 'Use Gmail (recommended)' },
                        { value: 'smtp', label: 'Custom SMTP', desc: 'Your own mail server' }
                      ].map((option) => (
                        <button
                          key={option.value}
                          onClick={() => setEmailProvider(option.value as any)}
                          className={`p-4 border-2 rounded-lg text-left transition ${
                            emailProvider === option.value
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="font-medium text-gray-900">{option.label}</div>
                          <div className="text-xs text-gray-600 mt-1">{option.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sender Name</label>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Your Company Name"
                    />
                    <p className="text-xs text-gray-500 mt-1">This name will appear as the email sender</p>
                  </div>

                  <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800">
                      💡 <strong>Note:</strong> You can configure detailed SMTP settings later in Settings → Email tab.
                    </p>
                  </div>
                </div>
              )}

              {/* Other steps - redirect to settings */}
              {['sidebar', 'employees', 'pricing', 'suppliers', 'documents'].includes(currentStep) && (
                <div className="text-center py-8">
                  <div className="text-6xl mb-4">⚙️</div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    Configure in Settings
                  </h4>
                  <p className="text-sm text-gray-600 mb-6">
                    This section is best configured in the full settings page where you have more options.
                  </p>
                  <button
                    onClick={() => goToSettings(currentStep)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
                  >
                    Go to Settings
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {stepConfig[currentStep].required ? (
                <span className="text-red-500">* Required</span>
              ) : (
                <span className="text-green-600">✓ Optional</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!stepConfig[currentStep].required && (
                <button
                  onClick={skipStep}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium transition"
                >
                  Skip
                </button>
              )}
              
              {!['sidebar', 'employees', 'pricing', 'suppliers', 'documents'].includes(currentStep) && (
                <button
                  onClick={saveStep}
                  disabled={saving || (currentStep === 'company' && (!companyName || !companyEmail || !companyPhone))}
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {saving ? 'Saving...' : currentStepIndex === steps.length - 1 ? 'Finish' : 'Next'}
                  {!saving && <ChevronRight className="w-4 h-4" />}
                </button>
              )}

              {['sidebar', 'employees', 'pricing', 'suppliers', 'documents'].includes(currentStep) && (
                <button
                  onClick={skipStep}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition flex items-center gap-2"
                >
                  Continue
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
