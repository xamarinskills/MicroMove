import React, { useState, useEffect } from 'react';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import { useChallenges, ChallengeTemplate, ChallengeAssignment } from '../../hooks/useChallenges';
import { useAuth } from '../../hooks/useAuth';
import UpgradeBanner from '../../components/UpgradeBanner';
import './Challenges.css';

export default function Challenges() {
  const { meetsplan } = useAuth();
  const hasPro = meetsplan('pro');
  const {
    browse,
    mine,
    leaderboard,
    detail,
    join,
    patchProgress,
    createChallenge,
    leaderboardTemplateId,
    setLeaderboardTemplateId,
    detailId,
    setDetailId,
    toast,
    isJoined,
    isLoading
  } = useChallenges();

  const [activeTab, setActiveTab] = useState<'mine' | 'browse' | 'leaderboard' | 'history'>('mine');
  const [filterCat, setFilterCat] = useState<'all' | 'solo' | 'team'>('all');

  // Slider modal state
  const [sliderOpen, setSliderOpen] = useState(false);
  const [sliderData, setSliderData] = useState<{ id: string, name: string, val: number } | null>(null);

  // Challenge Creation Form state
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<Partial<ChallengeTemplate>>({ 
    name: '', description: '', duration_weeks: 4, difficulty: 'beginner', is_public: true, category: 'solo' 
  });

  // Data
  const myAssignments = mine.data?.assignments || [];
  const activeAssignments = myAssignments.filter(a => a.is_active && a.progress_pct < 100);
  const historyAssignments = myAssignments.filter(a => !a.is_active || a.progress_pct === 100);
  
  const browseChallenges = browse.data?.challenges || [];
  const filteredBrowse = browseChallenges.filter(c => !isJoined(c.id) && (filterCat === 'all' || c.category === filterCat));

  const lbData = leaderboard.data?.leaderboard || [];

  const handleUpdateProgress = (assignment: ChallengeAssignment) => {
    setSliderData({ id: assignment.id, name: assignment.template.name, val: assignment.progress_pct });
    setSliderOpen(true);
  };

  const submitProgress = () => {
    if (!sliderData) return;
    patchProgress.mutate({ assignmentId: sliderData.id, progress_pct: sliderData.val });
    setSliderOpen(false);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createChallenge.mutate(createForm);
    setShowCreate(false);
  };

  const renderProgressRing = (pct: number) => {
    const radius = 20;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (pct / 100) * circumference;
    
    return (
      <div className="cp-ring-wrap">
        <svg width="50" height="50" viewBox="0 0 50 50">
          <circle className="cp-ring-bg" cx="25" cy="25" r={radius} />
          <circle 
            className="cp-ring-fill" 
            cx="25" cy="25" r={radius} 
            style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
          />
        </svg>
        <span className="cp-ring-text">{pct}%</span>
      </div>
    );
  };

  return (
    <div className="layout-wrap">
      <AppSidebar />
      <Cursor />

      <main className="main-content">
        <div className="challenges-page">
          {toast && (
            <div style={{ position: 'fixed', top: '20px', right: '20px', background: 'var(--ac, #c8f135)', color: '#000', padding: '12px 24px', borderRadius: '8px', zIndex: 9999, fontWeight: 600, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
              {toast}
            </div>
          )}

          <header className="page-header">
            <h1 className="page-title">Challenges</h1>
            <p className="page-subtitle">Push your limits, join the community, and track your progress.</p>
          </header>

          <div className="tab-bar">
            <button className={`tab ${activeTab === 'mine' ? 'on tbon' : ''}`} onClick={() => setActiveTab('mine')}>
              🎯 My Challenges <span className="tab-badge">{activeAssignments.length}</span>
            </button>
            <button className={`tab ${activeTab === 'browse' ? 'on tbon' : ''}`} onClick={() => setActiveTab('browse')}>
              🌍 Browse <span className="tab-badge">{filteredBrowse.length}</span>
            </button>
            <button className={`tab ${activeTab === 'leaderboard' ? 'on tbon' : ''}`} onClick={() => setActiveTab('leaderboard')}>
              🏆 Leaderboard
            </button>
            <button className={`tab ${activeTab === 'history' ? 'on tbneu' : ''}`} onClick={() => setActiveTab('history')}>
              📜 History <span className="tab-badge" style={{background: 'rgba(255,255,255,0.2)', color:'#fff'}}>{historyAssignments.length}</span>
            </button>
          </div>

          {/* TAB 1: My Challenges */}
          <div id="view-mine" className={`tab-view ${activeTab === 'mine' ? 'on' : ''}`}>
            {activeAssignments.length === 0 ? (
              <div className="empty-state">
                <h2>No active challenges</h2>
                <p>Head over to the Browse tab to find your next goal.</p>
                <button className="btn-primary" onClick={() => setActiveTab('browse')} style={{marginTop: '16px'}}>Browse Challenges</button>
              </div>
            ) : (
              <div className="challenges-grid">
                {activeAssignments.map(a => (
                  <div key={a.id} className="challenge-card">
                    <div className="challenge-head">
                      <div className="ch-title-wrap">
                        <div className="ch-emoji">{a.template.emoji || '🎯'}</div>
                        <div>
                          <h3 className="ch-name">{a.template.name}</h3>
                          <div className="ch-meta">
                            <span className="challenge-status cs-active">Active</span>
                            <span>{a.template.duration_weeks} weeks</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="challenge-desc">{a.template.description}</p>
                    <div className="challenge-footer">
                      {renderProgressRing(a.progress_pct)}
                      <button className="btn-secondary" onClick={() => handleUpdateProgress(a)}>Update Progress</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* TAB 2: Browse */}
          <div id="view-browse" className={`tab-view ${activeTab === 'browse' ? 'on' : ''}`}>
            <div className="filter-controls">
              <select className="lb-select" value={filterCat} onChange={e => setFilterCat(e.target.value as any)}>
                <option value="all">All Categories</option>
                <option value="solo">Solo Challenges</option>
                <option value="team">Team Challenges</option>
              </select>
              <button className="btn-primary" onClick={() => setShowCreate(true)}>+ Create Challenge</button>
            </div>
            
            {isLoading ? <p>Loading challenges...</p> : (
              <div className="challenges-grid">
                {filteredBrowse.map(c => {
                  const isLockedTeam = c.category === 'team' && !hasPro;
                  return (
                  <div key={c.id} className="challenge-card" onClick={() => !isLockedTeam && setDetailId(c.id)} style={{ position: 'relative', overflow: 'hidden' }}>
                    <div style={{ filter: isLockedTeam ? 'blur(4px)' : 'none', pointerEvents: isLockedTeam ? 'none' : 'auto', transition: 'filter 0.3s' }}>
                      <div className="challenge-head">
                        <div className="ch-title-wrap">
                          <div className="ch-emoji">{c.emoji || '🌍'}</div>
                          <div>
                            <h3 className="ch-name">{c.name}</h3>
                            <div className="ch-meta">
                              <span className="challenge-status cs-upcoming">{c.difficulty}</span>
                              <span>{c.duration_weeks} weeks</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <p className="challenge-desc">{c.description}</p>
                      <div className="challenge-footer">
                        <span style={{color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem'}}>👥 {c.participant_count || 0} joined</span>
                        <button 
                          className="btn-primary" 
                          onClick={(e) => { e.stopPropagation(); join.mutate(c.id); }}
                          disabled={join.isPending}
                        >
                          {join.isPending ? 'Joining...' : 'Join →'}
                        </button>
                      </div>
                    </div>
                    {isLockedTeam && <UpgradeBanner featureName="Team Challenges" requiredPlan="pro" />}
                  </div>
                )})}
              </div>
            )}
          </div>

          {/* TAB 3: Leaderboard */}
          <div id="view-leaderboard" className={`tab-view ${activeTab === 'leaderboard' ? 'on' : ''}`}>
            <div className="lb-filters">
              <select 
                className="lb-select" 
                value={leaderboardTemplateId || ''} 
                onChange={e => setLeaderboardTemplateId(e.target.value)}
              >
                <option value="" disabled>Select a challenge...</option>
                {browseChallenges.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {!leaderboardTemplateId ? (
              <div className="empty-state">Select a challenge above to view the leaderboard.</div>
            ) : leaderboard.isLoading ? (
              <p>Loading leaderboard...</p>
            ) : lbData.length === 0 ? (
              <div className="empty-state">No participants yet. Be the first!</div>
            ) : (
              <div className="lb-list">
                {lbData.map((entry, idx) => (
                  <div key={entry.user_id} className={`lb-row ${idx < 3 ? `top-${idx+1}` : ''}`}>
                    <div className="lb-rank">#{entry.rank}</div>
                    <div className="lb-user">
                      <div className="lb-avatar">{entry.display_name.charAt(0).toUpperCase()}</div>
                      <div className="lb-name">{entry.display_name}</div>
                    </div>
                    <div className="lb-stats">
                      <div className="lb-prog">{entry.progress_pct}%</div>
                      <div className="lb-days">{entry.days_active} days active</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* TAB 4: History */}
          <div id="view-history" className={`tab-view ${activeTab === 'history' ? 'on' : ''}`}>
            {historyAssignments.length === 0 ? (
              <div className="empty-state">No completed or past challenges.</div>
            ) : (
              <div className="challenges-grid">
                {historyAssignments.map(a => (
                  <div key={a.id} className="challenge-card" style={{ opacity: 0.8 }}>
                    <div className="challenge-head">
                      <div className="ch-title-wrap">
                        <div className="ch-emoji" style={{ filter: 'grayscale(1)' }}>{a.template.emoji || '🏆'}</div>
                        <div>
                          <h3 className="ch-name">{a.template.name}</h3>
                          <div className="ch-meta">
                            <span className="challenge-status cs-ended">{a.progress_pct === 100 ? 'Completed' : 'Ended'}</span>
                            <span>{new Date(a.start_date).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="challenge-footer" style={{ marginTop: '20px' }}>
                      {renderProgressRing(a.progress_pct)}
                      <span style={{color: 'rgba(255,255,255,0.5)'}}>Final Progress</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </main>

      {/* Progress Slider Modal */}
      {sliderOpen && sliderData && (
        <div className="drawer-overlay open" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={() => setSliderOpen(false)}>
          <div className="slider-modal" onClick={e => e.stopPropagation()}>
            <h3>Update: {sliderData.name}</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span>Progress</span>
              <span style={{ color: 'var(--ac, #c8f135)', fontWeight: 'bold' }}>{sliderData.val}%</span>
            </div>
            <input 
              type="range" 
              className="prog-slider" 
              min="0" max="100" 
              value={sliderData.val} 
              onChange={e => setSliderData({...sliderData, val: parseInt(e.target.value)})}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button className="btn-secondary" onClick={() => setSliderOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={submitProgress}>Save Progress</button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <div className={`drawer-overlay ${detailId && !sliderOpen ? 'open' : ''}`} onClick={() => setDetailId(null)}>
        <div className="detail-drawer" onClick={e => e.stopPropagation()}>
          <button className="drawer-close" onClick={() => setDetailId(null)}>×</button>
          {detail.isLoading ? <p>Loading...</p> : detail.data && (
            <>
              <div className="ch-emoji" style={{ width: '80px', height: '80px', fontSize: '3rem', marginBottom: '20px' }}>
                {detail.data.emoji || '🌍'}
              </div>
              <h2 style={{ margin: '0 0 10px 0' }}>{detail.data.name}</h2>
              <div className="ch-meta" style={{ marginBottom: '20px' }}>
                <span className="challenge-status cs-upcoming">{detail.data.difficulty}</span>
                <span>{detail.data.duration_weeks} weeks</span>
                <span>{detail.data.category}</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, marginBottom: '30px' }}>
                {detail.data.description}
              </p>
              
              <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '12px', marginBottom: '30px' }}>
                <h4 style={{ margin: '0 0 10px 0', color: 'rgba(255,255,255,0.5)' }}>Challenge Details</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span>Sessions per week</span>
                  <strong>{detail.data.sessions_per_week || 3}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Reward Points</span>
                  <strong style={{ color: 'var(--ac, #c8f135)' }}>{detail.data.points || 500} XP</strong>
                </div>
              </div>

              <div style={{ marginTop: 'auto' }}>
                <button 
                  className="btn-primary" 
                  style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }}
                  onClick={() => { join.mutate(detail.data.id); setDetailId(null); }}
                  disabled={join.isPending || isJoined(detail.data.id)}
                >
                  {isJoined(detail.data.id) ? 'Joined ✓' : join.isPending ? 'Joining...' : 'Join Challenge'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create Challenge Modal */}
      {showCreate && (
        <div className="drawer-overlay open" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={() => setShowCreate(false)}>
          <div className="slider-modal" onClick={e => e.stopPropagation()} style={{ width: '500px' }}>
            <h3>Create Challenge</h3>
            <form onSubmit={handleCreateSubmit}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'rgba(255,255,255,0.7)' }}>Name</label>
                <input 
                  type="text" required 
                  style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px' }}
                  value={createForm.name} onChange={e => setCreateForm({...createForm, name: e.target.value})}
                />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: 'rgba(255,255,255,0.7)' }}>Description</label>
                <textarea 
                  required rows={3}
                  style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px' }}
                  value={createForm.description} onChange={e => setCreateForm({...createForm, description: e.target.value})}
                />
              </div>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'rgba(255,255,255,0.7)' }}>Duration (Weeks)</label>
                  <input 
                    type="number" min="1" max="12" required 
                    style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px' }}
                    value={createForm.duration_weeks} onChange={e => setCreateForm({...createForm, duration_weeks: parseInt(e.target.value)})}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'rgba(255,255,255,0.7)' }}>Category</label>
                  <select 
                    style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px' }}
                    value={createForm.category} onChange={e => setCreateForm({...createForm, category: e.target.value as any})}
                  >
                    <option value="solo">Solo</option>
                    <option value="team">Team</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={createChallenge.isPending}>
                  {createChallenge.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
