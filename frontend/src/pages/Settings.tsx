import { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Building2,
  Bot,
  Database,
  Bell,
  CreditCard,
  Save,
  Check,
  AlertCircle,
  KeyRound,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { supportApi } from '../api/support';

export default function Settings() {
  const { user, fetchUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  // Profile Form State
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [workspaceName, setWorkspaceName] = useState(user?.workspace?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Password Change State
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // AI Assistant Settings State
  const [assistantName, setAssistantName] = useState('Supportroot Assistant');
  const [greetingMessage, setGreetingMessage] = useState("Hello! How can I help you today?");
  const [tone, setTone] = useState('Professional');
  const [confidenceThreshold, setConfidenceThreshold] = useState(70);
  const [autoTicket, setAutoTicket] = useState(true);
  const [primaryColor, setPrimaryColor] = useState('#8b5cf6');
  const [savingAI, setSavingAI] = useState(false);
  const [aiSuccess, setAiSuccess] = useState('');
  const [aiError, setAiError] = useState('');

  // Knowledge Base Stats
  const [articleCount, setArticleCount] = useState(0);

  // Notifications State
  const [notifyOnTicket, setNotifyOnTicket] = useState(true);
  const [notifyOnUnresolved, setNotifyOnUnresolved] = useState(true);
  const [notifyWeeklySummary, setNotifyWeeklySummary] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
      setUsername(user.username || '');
      setEmail(user.email || '');
      setWorkspaceName(user.workspace?.name || '');
    }
  }, [user]);

  // Load Workspace AI configuration & KB stats
  useEffect(() => {
    api
      .get('/auth/workspace/')
      .then((res) => {
        if (res.data) {
          if (res.data.assistant_name) setAssistantName(res.data.assistant_name);
          if (res.data.greeting_message) setGreetingMessage(res.data.greeting_message);
          if (res.data.tone) setTone(res.data.tone);
          if (res.data.confidence_threshold) setConfidenceThreshold(res.data.confidence_threshold);
          if (res.data.auto_ticket_on_unresolved !== undefined) {
            setAutoTicket(res.data.auto_ticket_on_unresolved);
          }
          if (res.data.primary_color) setPrimaryColor(res.data.primary_color);
        }
      })
      .catch(() => {});

    supportApi
      .listArticles()
      .then((articles) => {
        setArticleCount(articles.length);
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccess('');
    setProfileError('');

    try {
      await api.patch('/auth/me/', {
        first_name: firstName,
        last_name: lastName,
        username,
        email,
        workspace_name: workspaceName,
      });
      await fetchUser();
      setProfileSuccess('Profile and workspace details updated successfully!');
      setTimeout(() => setProfileSuccess(''), 3500);
    } catch (err: any) {
      setProfileError(err?.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await api.post('/auth/change-password/', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordSuccess('Password successfully updated!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess('');
      }, 2000);
    } catch (err: any) {
      setPasswordError(err?.response?.data?.detail || 'Failed to change password. Check your current password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSaveAISettings = async () => {
    setSavingAI(true);
    setAiSuccess('');
    setAiError('');

    try {
      await api.patch('/auth/workspace/', {
        assistant_name: assistantName,
        greeting_message: greetingMessage,
        tone,
        confidence_threshold: confidenceThreshold,
        auto_ticket_on_unresolved: autoTicket,
        primary_color: primaryColor,
      });
      setAiSuccess('AI Assistant configurations saved successfully!');
      setTimeout(() => setAiSuccess(''), 3500);
    } catch (err: any) {
      setAiError(err?.response?.data?.detail || 'Failed to save assistant settings.');
    } finally {
      setSavingAI(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'company', label: 'Company & Team', icon: Building2 },
    { id: 'ai', label: 'AI Assistant', icon: Bot },
    { id: 'kb', label: 'Knowledge Base', icon: Database },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'billing', label: 'Plan & Billing', icon: CreditCard },
  ];

  const userInitial = (firstName || user?.username || 'U')[0].toUpperCase();

  return (
    <div className="max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <p className="text-surface-400 text-sm mt-1">
          Manage your account profile, workspace, and AI assistant configurations.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 mt-8">
        {/* Sidebar Nav */}
        <div className="w-full md:w-64 flex-shrink-0">
          <nav className="flex flex-row md:flex-col gap-1 overflow-x-auto pb-4 md:pb-0 hide-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-primary-500/10 text-primary-400'
                    : 'text-surface-400 hover:bg-white/5 hover:text-surface-200'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-fade-in">
              <form onSubmit={handleSaveProfile} className="glass p-6 rounded-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">Personal Information</h3>
                  <span className="text-xs text-surface-500 font-mono">ID: #{user?.id || 1}</span>
                </div>

                {profileSuccess && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{profileSuccess}</span>
                  </div>
                )}
                {profileError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-xl font-bold text-white shadow-lg">
                    {userInitial}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{firstName || user?.username || 'User'}</p>
                    <p className="text-xs text-surface-400">{user?.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="input text-sm"
                      placeholder="First Name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="input text-sm"
                      placeholder="Last Name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input text-sm"
                      placeholder="Email"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Username</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="input text-sm"
                      placeholder="Username"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-white/5">
                  <button type="submit" disabled={savingProfile} className="btn btn-primary flex items-center gap-2">
                    {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Save Profile Changes</span>
                  </button>
                </div>
              </form>

              {/* Security Section */}
              <div className="glass p-6 rounded-2xl space-y-4">
                <h3 className="text-lg font-semibold text-white">Security & Password</h3>
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <div className="flex items-center gap-3">
                    <KeyRound className="w-5 h-5 text-primary-400" />
                    <div>
                      <h4 className="text-sm font-medium text-white">Password</h4>
                      <p className="text-xs text-surface-500">Update your account password</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="btn btn-secondary btn-sm"
                  >
                    Change Password
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Company & Team Tab */}
          {activeTab === 'company' && (
            <div className="space-y-6 animate-fade-in">
              <div className="glass p-6 rounded-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">Company Workspace</h3>
                  <span className="badge badge-primary text-xs">Active Workspace</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Workspace Name</label>
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      className="input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Workspace ID</label>
                    <input
                      type="text"
                      value={`#${user?.workspace?.id || 1}`}
                      disabled
                      className="input text-sm opacity-60"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-white/5">
                  <button onClick={handleSaveProfile} disabled={savingProfile} className="btn btn-primary btn-sm flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    <span>Update Workspace Name</span>
                  </button>
                </div>
              </div>

              {/* Team Members List */}
              <div className="glass p-6 rounded-2xl space-y-4">
                <h3 className="text-lg font-semibold text-white">Workspace Team</h3>
                <div className="divide-y divide-white/5">
                  <div className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-300 text-xs font-bold">
                        {userInitial}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{firstName || user?.username || 'You'}</p>
                        <p className="text-xs text-surface-400">{user?.email}</p>
                      </div>
                    </div>
                    <span className="badge badge-success text-[11px]">Owner / Admin</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Assistant Tab */}
          {activeTab === 'ai' && (
            <div className="space-y-6 animate-fade-in">
              <div className="glass p-6 rounded-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white">AI Assistant Configuration</h3>
                    <p className="text-xs text-surface-400 mt-0.5">Customize how the AI talks to your customers.</p>
                  </div>
                  <span className="badge badge-success text-xs">Active</span>
                </div>

                {aiSuccess && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{aiSuccess}</span>
                  </div>
                )}
                {aiError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{aiError}</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Assistant Display Name</label>
                    <input
                      type="text"
                      value={assistantName}
                      onChange={(e) => setAssistantName(e.target.value)}
                      className="input text-sm"
                      placeholder="e.g. Acme Support AI"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Initial Greeting Message</label>
                    <textarea
                      rows={2}
                      value={greetingMessage}
                      onChange={(e) => setGreetingMessage(e.target.value)}
                      className="input text-sm resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-surface-300 mb-1.5">Tone of Voice</label>
                    <div className="grid grid-cols-3 gap-3">
                      {['Professional', 'Friendly', 'Concise'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTone(t)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-medium border transition-colors ${
                            tone === t
                              ? 'border-primary-500 bg-primary-500/15 text-primary-300 font-semibold'
                              : 'border-white/10 text-surface-400 hover:bg-white/5'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/5 space-y-4">
                    <h4 className="text-sm font-semibold text-white">Automation & Ticket Escalation</h4>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <div>
                        <p className="text-sm font-medium text-white">Auto-Raise Ticket on Unknown Queries</p>
                        <p className="text-xs text-surface-500 mt-0.5">
                          Automatically opens a support ticket and notifies your team when a customer asks something not in the knowledge base.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoTicket}
                        onChange={(e) => setAutoTicket(e.target.checked)}
                        className="w-5 h-5 accent-primary-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5">
                      <div>
                        <p className="text-sm font-medium text-white">Confidence Threshold</p>
                        <p className="text-xs text-surface-500 mt-0.5">Escalate if similarity score is below this percentage</p>
                      </div>
                      <select
                        value={confidenceThreshold}
                        onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                        className="input w-28 text-xs"
                      >
                        <option value={60}>60%</option>
                        <option value={70}>70%</option>
                        <option value={80}>80%</option>
                        <option value={90}>90%</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-white/5">
                    <button
                      onClick={handleSaveAISettings}
                      disabled={savingAI}
                      className="btn btn-primary flex items-center gap-2"
                    >
                      {savingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>Save Assistant Configuration</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Knowledge Base Tab */}
          {activeTab === 'kb' && (
            <div className="glass p-6 rounded-2xl space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">Knowledge Base Grounding</h3>
                  <p className="text-xs text-surface-400 mt-0.5">Documents powering your AI assistant answers.</p>
                </div>
                <Link to="/knowledge-base" className="btn btn-primary btn-sm flex items-center gap-1.5">
                  <span>Manage Documents</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <span className="text-xs text-surface-400">Total Articles</span>
                  <p className="text-2xl font-bold text-white mt-1">{articleCount}</p>
                </div>
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <span className="text-xs text-surface-400">Retrieval Model</span>
                  <p className="text-sm font-semibold text-primary-300 mt-1 font-mono">all-MiniLM-L6-v2</p>
                </div>
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <span className="text-xs text-surface-400">Language Model</span>
                  <p className="text-sm font-semibold text-primary-300 mt-1 font-mono">qwen2.5:3b (Ollama)</p>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="glass p-6 rounded-2xl space-y-6 animate-fade-in">
              <div>
                <h3 className="text-lg font-semibold text-white">Email & Notification Alerts</h3>
                <p className="text-xs text-surface-400 mt-0.5">Control when Supportroot AI notifies your team.</p>
              </div>

              {notifSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{notifSuccess}</span>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <div>
                    <p className="text-sm font-medium text-white">Ticket Generation Alert</p>
                    <p className="text-xs text-surface-500 mt-0.5">Send email to team when a customer creates or escalates a ticket</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyOnTicket}
                    onChange={(e) => setNotifyOnTicket(e.target.checked)}
                    className="w-5 h-5 accent-primary-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <div>
                    <p className="text-sm font-medium text-white">Unresolved Inquiry Notification</p>
                    <p className="text-xs text-surface-500 mt-0.5">Instantly email company staff if customer asks about missing documentation</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyOnUnresolved}
                    onChange={(e) => setNotifyOnUnresolved(e.target.checked)}
                    className="w-5 h-5 accent-primary-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5">
                  <div>
                    <p className="text-sm font-medium text-white">Weekly Analytics Digest</p>
                    <p className="text-xs text-surface-500 mt-0.5">Summary of deflection rate, ticket resolution, and top customer questions</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyWeeklySummary}
                    onChange={(e) => setNotifyWeeklySummary(e.target.checked)}
                    className="w-5 h-5 accent-primary-500 cursor-pointer"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-white/5">
                  <button
                    onClick={() => {
                      setNotifSuccess('Notification preferences saved!');
                      setTimeout(() => setNotifSuccess(''), 3000);
                    }}
                    className="btn btn-primary btn-sm flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Notifications</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Billing Tab */}
          {activeTab === 'billing' && (
            <div className="glass p-6 rounded-2xl space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">Subscription & Plan</h3>
                  <p className="text-xs text-surface-400 mt-0.5">Manage your organization's subscription tier.</p>
                </div>
                <span className="badge badge-success text-xs">Active Plan</span>
              </div>

              <div className="p-5 rounded-2xl bg-gradient-to-r from-primary-900/30 to-purple-900/20 border border-primary-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-primary-400">Current Plan</span>
                  <h4 className="text-xl font-bold text-white mt-1">Enterprise Developer Tier</h4>
                  <p className="text-xs text-surface-400 mt-1">Unlimited local AI queries • Custom Knowledge Bases • Embed Widget</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-white">$0</span>
                  <span className="text-xs text-surface-400"> / month</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-[#12121e] border border-white/10 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Change Password</h3>

            {passwordSuccess && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                <Check className="w-4 h-4 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}
            {passwordError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1">New Password (min 6 characters)</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input text-sm"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="btn btn-primary btn-sm flex items-center gap-1.5"
                >
                  {changingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Save Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
