import React, { useState, useMemo, useEffect } from 'react';
import { useConditions, Condition } from '../../hooks/useConditions';
import './PainConditions.css';

const CAT_COLORS: Record<string, string> = {
  upper: 'var(--accent3)',
  arm: 'var(--accent4)',
  back: 'var(--accent6)',
  hip: 'var(--accent)',
  eye: 'var(--accent5)',
  internal: 'var(--accent2)'
};

const CAT_LABELS: Record<string, string> = {
  upper: 'Neck & Shoulders',
  arm: 'Arms & Hands',
  back: 'Back & Core',
  hip: 'Hips & Legs',
  eye: 'Eyes & Head',
  internal: 'Internal'
};

const SEV_LABEL: Record<string, string> = {
  high: '🔴 High Risk',
  medium: '🟡 Moderate',
  low: '🟢 Preventable'
};

const SEV_CLASS: Record<string, string> = {
  high: 'sev-high',
  medium: 'sev-med',
  low: 'sev-low'
};

export default function PainConditions() {
  const {
    allConditions,
    userConditions,
    safeExercises,
    drawerCondition,
    activeZone,
    setActiveZone,
    drawerConditionSlug,
    setDrawerConditionSlug,
    trackCondition,
    untrackCondition,
    isTracking,
    getSeverity,
    getUserConditionId
  } = useConditions();

  const [searchQ, setSearchQ] = useState('');
  const [activeSev, setActiveSev] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalCondition, setModalCondition] = useState<Condition | null>(null);
  const [trackSeverity, setTrackSeverity] = useState('medium');
  const [trackNotes, setTrackNotes] = useState('');

  const conditions = allConditions.data || [];

  const handleZoneClick = (zone: string) => {
    setActiveZone(activeZone === zone ? 'all' : zone);
  };

  const filteredConditions = useMemo(() => {
    return conditions.filter(c => {
      // Map API fields if necessary, assuming body_region maps to our zones
      const region = c.body_region || c.cat || c.zone; 
      
      const catOk = activeZone === 'all' || region === activeZone;
      const sevOk = activeSev === 'all' || c.severity === activeSev;
      const searchLower = searchQ.toLowerCase();
      const qOk = !searchQ || 
        c.name.toLowerCase().includes(searchLower) || 
        (c.alias && c.alias.toLowerCase().includes(searchLower)) || 
        (c.tags && c.tags.some(t => t.toLowerCase().includes(searchLower))) || 
        (c.cause && c.cause.toLowerCase().includes(searchLower));
      return catOk && sevOk && qOk;
    });
  }, [conditions, activeZone, activeSev, searchQ]);

  const trackedCount = userConditions.data?.length || 0;
  const safeExCount = safeExercises.data?.length || 0;

  const openDrawer = (slug?: string, id?: number) => {
    if (slug) {
      setDrawerConditionSlug(slug);
    } else if (id) {
      const c = conditions.find(x => x.id === id);
      if (c && c.slug) setDrawerConditionSlug(c.slug);
    }
  };

  const closeDrawer = () => setDrawerConditionSlug(null);

  const openTrackModal = (e: React.MouseEvent, condition: Condition) => {
    e.stopPropagation();
    setModalCondition(condition);
    setTrackSeverity('medium');
    setTrackNotes('');
    setIsModalOpen(true);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (modalCondition) {
      trackCondition.mutate({
        condition_id: modalCondition.id,
        severity: trackSeverity,
        notes: trackNotes
      });
      setIsModalOpen(false);
      setModalCondition(null);
    }
  };

  const handleUntrack = (e: React.MouseEvent, conditionId: number) => {
    e.stopPropagation();
    const ucId = getUserConditionId(conditionId);
    if (ucId) {
      untrackCondition.mutate(ucId);
    }
  };

  return (
    <div className="content">
      {/* BODY MAP PANEL */}
      <div className="body-map-panel">
        <div className="map-card">
          <div className="map-header">
            <div>
              <div className="map-title">Body Map</div>
              <div className="map-sub">Click a zone to filter conditions</div>
            </div>
            <div className="map-hint"><div className="map-hint-dot"></div> Interactive</div>
          </div>
          <div className="body-map-wrap">
            <svg className="body-svg" viewBox="0 0 200 420" fill="none" xmlns="http://www.w3.org/2000/svg">
              <ellipse cx="100" cy="30" rx="20" ry="24" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="70" y="52" width="60" height="90" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="75" y="140" width="50" height="80" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="35" y="55" width="35" height="80" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="130" y="55" width="35" height="80" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <ellipse cx="52" cy="146" rx="14" ry="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <ellipse cx="148" cy="146" rx="14" ry="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="77" y="218" width="20" height="100" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="103" y="218" width="20" height="100" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="77" y="316" width="20" height="80" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <rect x="103" y="316" width="20" height="80" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <ellipse cx="87" cy="401" rx="15" ry="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
              <ellipse cx="113" cy="401" rx="15" ry="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>

              <g className={`body-zone ${activeZone === 'eye' ? 'selected' : ''}`} onClick={() => handleZoneClick('eye')}>
                <ellipse cx="100" cy="30" rx="22" ry="26" className="zone-fill" fill="#8C35F1"/>
                <circle cx="100" cy="30" r="28" stroke="#8C35F1" className="hotspot-ring"/>
                <text x="100" y="27" className="zone-label">Eyes</text>
              </g>
              <g className={`body-zone ${activeZone === 'upper' ? 'selected' : ''}`} onClick={() => handleZoneClick('upper')}>
                <rect x="60" y="50" width="80" height="55" rx="10" className="zone-fill" fill="#F1358C"/>
                <rect x="60" y="50" width="80" height="55" rx="10" stroke="#F1358C" className="hotspot-ring"/>
                <text x="100" y="78" className="zone-label">Neck & Shoulders</text>
              </g>
              <g className={`body-zone ${activeZone === 'arm' ? 'selected' : ''}`} onClick={() => handleZoneClick('arm')}>
                <rect x="33" y="53" width="39" height="107" rx="10" className="zone-fill" fill="#F1A935"/>
                <rect x="128" y="53" width="39" height="107" rx="10" className="zone-fill" fill="#F1A935"/>
                <text x="52" y="100" className="zone-label" style={{fontSize:'7px'}}>Arm</text>
                <text x="147" y="100" className="zone-label" style={{fontSize:'7px'}}>Arm</text>
              </g>
              <g className={`body-zone ${activeZone === 'back' ? 'selected' : ''}`} onClick={() => handleZoneClick('back')}>
                <rect x="68" y="104" width="64" height="118" rx="8" className="zone-fill" fill="#358CF1"/>
                <rect x="68" y="104" width="64" height="118" rx="8" stroke="#358CF1" className="hotspot-ring"/>
                <text x="100" y="158" className="zone-label">Back & Core</text>
              </g>
              <g className={`body-zone ${activeZone === 'hip' ? 'selected' : ''}`} onClick={() => handleZoneClick('hip')}>
                <rect x="70" y="215" width="60" height="185" rx="8" className="zone-fill" fill="#C8F135"/>
                <rect x="70" y="215" width="60" height="185" rx="8" stroke="#C8F135" className="hotspot-ring"/>
                <text x="100" y="308" className="zone-label">Hips & Legs</text>
              </g>
            </svg>
          </div>

          <div className="region-pills">
            <button className={`reg-pill ${activeZone === 'all' ? 'active' : ''}`} onClick={() => handleZoneClick('all')} style={activeZone === 'all' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--text)'}}></div> All zones
            </button>
            <button className={`reg-pill ${activeZone === 'eye' ? 'active' : ''}`} onClick={() => handleZoneClick('eye')} style={activeZone === 'eye' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--accent5)'}}></div> Eyes
            </button>
            <button className={`reg-pill ${activeZone === 'upper' ? 'active' : ''}`} onClick={() => handleZoneClick('upper')} style={activeZone === 'upper' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--accent3)'}}></div> Neck
            </button>
            <button className={`reg-pill ${activeZone === 'arm' ? 'active' : ''}`} onClick={() => handleZoneClick('arm')} style={activeZone === 'arm' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--accent4)'}}></div> Arms
            </button>
            <button className={`reg-pill ${activeZone === 'back' ? 'active' : ''}`} onClick={() => handleZoneClick('back')} style={activeZone === 'back' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--accent6)'}}></div> Back
            </button>
            <button className={`reg-pill ${activeZone === 'hip' ? 'active' : ''}`} onClick={() => handleZoneClick('hip')} style={activeZone === 'hip' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--accent)'}}></div> Legs
            </button>
            <button className={`reg-pill ${activeZone === 'internal' ? 'active' : ''}`} onClick={() => handleZoneClick('internal')} style={activeZone === 'internal' ? {borderColor: 'rgba(255,255,255,.15)', color: 'var(--text)'} : {}}>
              <div className="rp-dot" style={{background: 'var(--accent2)'}}></div> Internal
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="right-panel">
        
        {/* CONDITION STATS STRIP */}
        <div style={{display: 'flex', gap: '16px', marginBottom: '8px'}}>
          <div className="mini-stat" style={{flex: 1, textAlign: 'left', display: 'flex', alignItems: 'center', gap: '12px', padding: '16px'}}>
            <div className="mini-val" style={{color: 'var(--accent3)'}}>{trackedCount}</div>
            <div className="mini-label" style={{marginTop: 0, fontSize: '.8rem'}}>Conditions<br/>Tracked</div>
          </div>
          <div className="mini-stat" style={{flex: 1, textAlign: 'left', display: 'flex', alignItems: 'center', gap: '12px', padding: '16px'}}>
            <div className="mini-val" style={{color: 'var(--accent)'}}>{safeExCount}</div>
            <div className="mini-label" style={{marginTop: 0, fontSize: '.8rem'}}>Safe Exercises<br/>Available</div>
          </div>
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <div className="search-wrap">
            <span className="search-icon">🔍</span>
            <input 
              className="search-input" 
              type="text" 
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search conditions, symptoms, body parts…" 
            />
          </div>
          <div className="sev-filter">
            <button className={`sev-btn ${activeSev === 'all' ? 'active-all' : ''}`} onClick={() => setActiveSev('all')}>All</button>
            <button className={`sev-btn ${activeSev === 'high' ? 'active-high' : ''}`} onClick={() => setActiveSev('high')}>🔴 High</button>
            <button className={`sev-btn ${activeSev === 'medium' ? 'active-med' : ''}`} onClick={() => setActiveSev('medium')}>🟡 Medium</button>
            <button className={`sev-btn ${activeSev === 'low' ? 'active-low' : ''}`} onClick={() => setActiveSev('low')}>🟢 Low</button>
          </div>
        </div>

        <div className="grid-header">
          <div className="grid-title">All Conditions</div>
          <div className="grid-count">{filteredConditions.length} conditions</div>
        </div>

        <div className="cond-grid">
          {filteredConditions.length === 0 ? (
            <div className="empty-state">
              <span className="empty-emoji">🔍</span>
              <div className="empty-title">No conditions found</div>
              <div style={{fontSize: '.8rem', color: 'var(--muted)'}}>Try a different search or filter combination.</div>
            </div>
          ) : (
            filteredConditions.map((c, i) => {
              const region = c.body_region || c.cat || c.zone || 'upper';
              const color = CAT_COLORS[region] || 'var(--accent)';
              const tracked = isTracking(c.id);
              const userSev = getSeverity(c.id);

              return (
                <div key={c.id} className="cond-card" style={{ animationDelay: `${i * 0.04}s` } as React.CSSProperties} onClick={() => openDrawer(c.slug, c.id)}>
                  <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: color, opacity: .5}}></div>
                  <div className="cond-top">
                    <span className="cond-emoji">{c.icon || c.emoji || '😣'}</span>
                    <span className={`cond-sev ${SEV_CLASS[c.severity] || 'sev-med'}`}>{SEV_LABEL[c.severity] || '🟡 Moderate'}</span>
                  </div>
                  <div className="cond-body">
                    <span className="cond-cat-badge" style={{color: color}}>{CAT_LABELS[region] || region}</span>
                    <div className="cond-name">{c.name}</div>
                    {c.alias && <div style={{fontSize: '.7rem', color: 'var(--muted)', marginBottom: '6px', fontStyle: 'italic'}}>{c.alias}</div>}
                    <div className="cond-cause">{(c.description || c.cause || '').slice(0, 100)}…</div>
                    {c.tags && (
                      <div className="cond-tags">
                        {c.tags.slice(0, 3).map(t => <span key={t} className="cond-tag">{t}</span>)}
                      </div>
                    )}
                    <div className="cond-footer" style={{marginTop: 'auto', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'stretch'}}>
                      {tracked ? (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                          <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                            <span className="cond-ex-dot"></span>
                            <span style={{fontSize: '.75rem', color: 'var(--text)', fontWeight: 600}}>✓ Tracked</span>
                            {userSev && <span style={{fontSize: '.65rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)'}}>{userSev}</span>}
                          </div>
                          <button className="btn-remove" onClick={(e) => handleUntrack(e, c.id)}>Remove</button>
                        </div>
                      ) : (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                          <div className="cond-ex-count"><div className="cond-ex-dot"></div>{c.exercises?.length || 0} exercises</div>
                          <button className="btn-track" onClick={(e) => openTrackModal(e, c)}>Track This</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* DRAWER */}
      <div className={`drawer-overlay ${drawerConditionSlug ? 'open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) closeDrawer(); }}>
        <div className="drawer">
          {drawerCondition.data ? (
            <>
              <div className="drawer-hero">
                <div className="drawer-close" onClick={closeDrawer}>✕</div>
                <span className="drawer-emoji">{drawerCondition.data.icon || drawerCondition.data.emoji || '😣'}</span>
                <div className="drawer-cat">{CAT_LABELS[drawerCondition.data.body_region || drawerCondition.data.cat || 'upper']}</div>
                <div className="drawer-title">{drawerCondition.data.name}</div>
                <div className="drawer-badges">
                  <span className={`dbadge dbadge-sev-${drawerCondition.data.severity}`}>{SEV_LABEL[drawerCondition.data.severity] || drawerCondition.data.severity}</span>
                  <span className="dbadge dbadge-pos">{CAT_LABELS[drawerCondition.data.body_region || drawerCondition.data.cat || 'upper']}</span>
                </div>
              </div>
              <div className="drawer-body">
                {drawerCondition.data.stats && (
                  <div className="stat-strip">
                    {drawerCondition.data.stats.map((s, i) => (
                      <div key={i} className="strip-item">
                        <div className="strip-val" style={{color: CAT_COLORS[drawerCondition.data.body_region || drawerCondition.data.cat || 'upper']}}>{s.val}</div>
                        <div className="strip-label">{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="drawer-section">
                  <div className="ds-title">Description</div>
                  <div className="cause-box" dangerouslySetInnerHTML={{__html: drawerCondition.data.description || drawerCondition.data.fullCause || drawerCondition.data.cause || ''}} />
                </div>
                
                {drawerCondition.data.safe_exercises && drawerCondition.data.safe_exercises.length > 0 && (
                  <div className="drawer-section">
                    <div className="ds-title">Safe Exercises</div>
                    <div className="exercises-grid-mini">
                      {drawerCondition.data.safe_exercises.map((e: any, i: number) => (
                        <div key={i} className="ex-mini-card">
                          <div className="ex-mini-emoji">{e.emoji || '🧘'}</div>
                          <div>
                            <div className="ex-mini-name">{e.name}</div>
                            <div className="ex-mini-dur">⏱ {e.dur || '1m'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {drawerCondition.data.blocked_exercises && drawerCondition.data.blocked_exercises.length > 0 && (
                  <div className="drawer-section">
                    <div className="ds-title">Blocked Exercises (Avoid)</div>
                    <div className="warning-box">
                      <div className="warn-icon">🚫</div>
                      <div>
                        Avoid: {drawerCondition.data.blocked_exercises.map((e: any) => e.name).join(', ')}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{padding: '40px', textAlign: 'center', color: 'var(--muted)'}}>Loading details...</div>
          )}
        </div>
      </div>

      {/* TRACK MODAL */}
      <div className={`modal-overlay ${isModalOpen ? 'open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}>
        <div className="modal-content">
          <div className="modal-header">Track Condition</div>
          {modalCondition && <div style={{marginBottom: '16px', color: 'var(--text)', fontWeight: 600}}>{modalCondition.name}</div>}
          
          <form onSubmit={handleTrackSubmit}>
            <label className="modal-label">Severity Level</label>
            <select 
              className="modal-select" 
              value={trackSeverity} 
              onChange={(e) => setTrackSeverity(e.target.value)}
            >
              <option value="mild">Mild (Occasional discomfort)</option>
              <option value="moderate">Moderate (Frequent, distracting)</option>
              <option value="severe">Severe (Affects daily tasks)</option>
            </select>

            <label className="modal-label">Personal Notes (Optional)</label>
            <textarea 
              className="modal-textarea" 
              placeholder="e.g., Starts hurting after 2 hours of typing..."
              value={trackNotes}
              onChange={(e) => setTrackNotes(e.target.value)}
            ></textarea>

            <div className="modal-actions">
              <button type="button" className="btn-cancel" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn-submit">Track Condition</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
