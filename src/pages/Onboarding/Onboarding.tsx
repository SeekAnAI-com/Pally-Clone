import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Instagram, Twitter, Facebook, Linkedin, CheckCircle } from 'lucide-react';
import clsx from 'clsx';

type Step = 1 | 2 | 3;

interface SocialPlatform {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
}

const platforms: SocialPlatform[] = [
  { id: 'instagram', name: 'Instagram', icon: <Instagram size={20} />, color: '#E4405F' },
  { id: 'twitter', name: 'X (Twitter)', icon: <Twitter size={20} />, color: '#1DA1F2' },
  { id: 'facebook', name: 'Facebook', icon: <Facebook size={20} />, color: '#1877F2' },
  { id: 'linkedin', name: 'LinkedIn', icon: <Linkedin size={20} />, color: '#0A66C2' },
];

const timezones = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
];

const goals = [
  { id: 'schedule', label: 'Schedule posts in advance' },
  { id: 'analytics', label: 'Track analytics & growth' },
  { id: 'collaborate', label: 'Collaborate with my team' },
  { id: 'manage', label: 'Manage multiple accounts' },
  { id: 'content', label: 'Plan content calendar' },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState<Step>(1);
  const [workspaceName, setWorkspaceName] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
  );
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const togglePlatform = (id: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const toggleGoal = (id: string) => {
    setSelectedGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  };

  const handleNext = () => {
    if (step < 3) setStep((step + 1) as Step);
  };

  const handleBack = () => {
    if (step > 1) setStep((step - 1) as Step);
  };

  const handleFinish = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // TODO: Save workspace and preferences to InsForge database
    // For now, navigate to dashboard
    setTimeout(() => {
      setLoading(false);
      navigate('/dashboard');
    }, 600);
  };

  const stepLabels = ['Workspace', 'Connect accounts', 'Preferences'];

  return (
    <div className="onboarding-page">
      <div className="onboarding-container">
        <div className="onboarding-header">
          <span className="logo">Pally</span>
          <p className="onboarding-greeting">
            Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''}! Let's get you set up.
          </p>
        </div>

        <div className="onboarding-steps">
          {stepLabels.map((label, i) => {
            const stepNum = (i + 1) as Step;
            const completed = step > stepNum;
            return (
              <div
                key={label}
                className={clsx('onboarding-step', {
                  active: step === stepNum,
                  completed,
                })}
              >
                <span className="step-number">
                  {completed ? <CheckCircle size={16} /> : stepNum}
                </span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        <form onSubmit={step === 3 ? handleFinish : (e) => { e.preventDefault(); handleNext(); }}>
          {/* Step 1: Workspace */}
          {step === 1 && (
            <div className="onboarding-content">
              <h2>Name your workspace</h2>
              <p className="onboarding-subtitle">
                This is where you'll manage your social media. You can use your brand name, company, or project.
              </p>
              <div className="form-field">
                <input
                  type="text"
                  placeholder="e.g. My Brand, Acme Inc."
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="onboarding-input"
                  autoFocus
                  required
                />
              </div>
            </div>
          )}

          {/* Step 2: Connect accounts */}
          {step === 2 && (
            <div className="onboarding-content">
              <h2>Connect your social accounts</h2>
              <p className="onboarding-subtitle">
                Select the platforms you want to manage. You can connect them later too.
              </p>
              <div className="platform-grid">
                {platforms.map((platform) => {
                  const selected = selectedPlatforms.includes(platform.id);
                  return (
                    <button
                      key={platform.id}
                      type="button"
                      className={clsx('platform-card', { selected })}
                      onClick={() => togglePlatform(platform.id)}
                      style={selected ? { borderColor: platform.color } : undefined}
                    >
                      <div className="platform-icon" style={{ color: platform.color }}>
                        {platform.icon}
                      </div>
                      <span className="platform-name">{platform.name}</span>
                      {selected && (
                        <CheckCircle size={16} className="platform-check" style={{ color: platform.color }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Preferences */}
          {step === 3 && (
            <div className="onboarding-content">
              <h2>Almost done!</h2>
              <p className="onboarding-subtitle">
                Help us personalize your experience.
              </p>

              <div className="form-field" style={{ marginBottom: 24 }}>
                <label htmlFor="timezone">Your timezone</label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="onboarding-select"
                >
                  {timezones.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>What are your main goals?</label>
                <div className="goals-grid">
                  {goals.map((goal) => {
                    const selected = selectedGoals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        className={clsx('goal-chip', { selected })}
                        onClick={() => toggleGoal(goal.id)}
                      >
                        {selected && <CheckCircle size={14} />}
                        {goal.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="onboarding-actions">
            {step > 1 && (
              <button type="button" className="btn btn-ghost" onClick={handleBack}>
                Back
              </button>
            )}
            {step === 2 && (
              <button type="button" className="btn btn-ghost" onClick={handleNext}>
                Skip for now
              </button>
            )}
            {step < 3 ? (
              <button
                type="submit"
                className="btn btn-primary"
                disabled={step === 1 && !workspaceName.trim()}
              >
                Continue
              </button>
            ) : (
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Setting up...' : 'Go to Dashboard'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
