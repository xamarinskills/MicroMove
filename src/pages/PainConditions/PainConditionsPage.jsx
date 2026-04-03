import React, { useState, useMemo, useEffect } from 'react';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import BodyMap from './components/BodyMap';
import ConditionCard from './components/ConditionCard';
import ConditionDrawer from './components/ConditionDrawer';
import PainProfileCard from './components/PainProfileCard';
import { conditions } from './painData';
import './PainConditions.css';

const categories = [
  { id: 'all', label: '🔥 All', icon: '', count: 30 },
  { id: 'upper', label: '🦒 Neck & Shoulders', icon: '', count: 6 },
  { id: 'arm', label: '✋ Arms & Hands', icon: '', count: 5 },
  { id: 'back', label: '🔵 Back', icon: '', count: 6 },
  { id: 'hip', label: '🦵 Hips & Legs', icon: '', count: 7 },
  { id: 'eye', label: '👁️ Eyes & Head', icon: '', count: 3 },
  { id: 'internal', label: '🫁 Internal', icon: '', count: 3 },
];

const catTitles = {
  all: 'All Conditions',
  upper: 'Neck & Shoulders',
  arm: 'Arms & Hands',
  back: 'Back & Core',
  hip: 'Hips & Legs',
  eye: 'Eyes & Head',
  internal: 'Internal'
};

export default function PainConditionsPage() {
  const [activeZone, setActiveZone] = useState('all');
  const [activeCat, setActiveCat] = useState('all');
  const [activeSev, setActiveSev] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCondId, setSelectedCondId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Sync Zone and Category
  const handleZoneClick = (zone) => {
    setActiveZone(zone);
    setActiveCat(zone);
  };

  const handleCatClick = (cat) => {
    setActiveCat(cat);
    setActiveZone(cat); // Simple sync
  };

  const currentCondition = useMemo(() => {
    return conditions.find(c => c.id === selectedCondId);
  }, [selectedCondId]);

  const filteredConditions = useMemo(() => {
    return conditions.filter(c => {
      const catOk = activeCat === 'all' || c.cat === activeCat;
      const sevOk = activeSev === 'all' || c.severity === activeSev;
      const query = searchQuery.toLowerCase();
      const qOk = !query || 
                  c.name.toLowerCase().includes(query) || 
                  c.alias.toLowerCase().includes(query) || 
                  c.tags.some(t => t.toLowerCase().includes(query)) || 
                  c.cause.toLowerCase().includes(query);
      return catOk && sevOk && qOk;
    });
  }, [activeCat, activeSev, searchQuery]);

  const openDrawer = (id) => {
    setSelectedCondId(id);
    setIsDrawerOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    document.body.style.overflow = '';
  };

  return (
    <div className="pain-page">
      <Cursor />
      <AppSidebar />
      <main className="pain-main">
        <div className="topbar">
          <div className="tb-left">
            <h1>Pain Conditions</h1>
            <p>30 desk-related conditions · causes, risk levels & targeted exercise fixes</p>
          </div>
          <div className="tb-right">
            <button className="tb-btn" onClick={() => alert('Exporting report...')}>📤 Export My Pain Report</button>
            <button className="tb-btn primary" onClick={() => alert('Building relief plan...')}>🎯 Build My Relief Plan</button>
          </div>
        </div>

        <div className="pain-content">
          <aside className="body-map-panel">
            <div className="map-card">
              <div className="map-header">
                <div>
                  <div className="map-title">Body Map</div>
                  <div className="map-sub">Click a zone to filter conditions</div>
                </div>
                <div className="map-hint">
                  <div className="map-hint-dot"></div> Interactive
                </div>
              </div>
              <BodyMap activeZone={activeZone} onZoneClick={handleZoneClick} />
              
              <div className="region-pills">
                <button 
                  className={`reg-pill ${activeZone === 'all' ? 'active' : ''}`} 
                  onClick={() => handleZoneClick('all')}
                >
                  <div className="rp-dot" style={{ background: 'var(--text)' }}></div> All zones
                </button>
                {/* Specific zone pills are mapped from categories for brevity */}
                {categories.slice(1).map(cat => (
                  <button 
                    key={cat.id}
                    className={`reg-pill ${activeZone === cat.id ? 'active' : ''}`}
                    onClick={() => handleZoneClick(cat.id)}
                  >
                    <div className="rp-dot" style={{ background: `var(--accent${cat.id === 'upper' ? '3' : cat.id === 'arm' ? '4' : cat.id === 'back' ? '6' : cat.id === 'hip' ? '' : cat.id === 'eye' ? '5' : '2'})` }}></div> 
                    {cat.label.split(' ').slice(1).join(' ')}
                  </button>
                ))}
              </div>

              <div className="stats-row">
                <div className="mini-stat">
                  <div className="mini-val" style={{ color: '#F1358C' }}>8</div>
                  <div className="mini-label">High Risk</div>
                </div>
                <div className="mini-stat">
                  <div className="mini-val" style={{ color: '#F1A935' }}>14</div>
                  <div className="mini-label">Moderate</div>
                </div>
                <div className="mini-stat">
                  <div className="mini-val" style={{ color: 'var(--accent)' }}>8</div>
                  <div className="mini-label">Preventable</div>
                </div>
              </div>
            </div>

            <PainProfileCard />
          </aside>

          <section className="pain-right-panel">
            <div className="filter-bar">
              <div className="search-wrap">
                <span className="search-icon">🔍</span>
                <input 
                  className="search-input" 
                  type="text" 
                  placeholder="Search conditions, symptoms, body parts…" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="sev-filter">
                <button className={`sev-btn ${activeSev === 'all' ? 'active-all' : ''}`} onClick={() => setActiveSev('all')}>All</button>
                <button className={`sev-btn ${activeSev === 'high' ? 'active-high' : ''}`} onClick={() => setActiveSev('high')}>🔴 High</button>
                <button className={`sev-btn ${activeSev === 'medium' ? 'active-medium' : ''}`} onClick={() => setActiveSev('medium')}>🟡 Medium</button>
                <button className={`sev-btn ${activeSev === 'low' ? 'active-low' : ''}`} onClick={() => setActiveSev('low')}>🟢 Low</button>
              </div>
            </div>

            <div className="cat-tabs">
              {categories.map(cat => (
                <button 
                  key={cat.id} 
                  className={`cat-tab ct-${cat.id} ${activeCat === cat.id ? 'active' : ''}`}
                  onClick={() => handleCatClick(cat.id)}
                >
                  {cat.label} <span className="ct-count">{cat.id === 'all' ? conditions.length : conditions.filter(c => c.cat === cat.id).length}</span>
                </button>
              ))}
            </div>

            <div className="grid-header">
              <div className="grid-title">{catTitles[activeCat]}</div>
              <div className="grid-count">{filteredConditions.length} condition{filteredConditions.length !== 1 ? 's' : ''}</div>
            </div>

            <div className="cond-grid">
              {filteredConditions.length > 0 ? (
                filteredConditions.map((condition, index) => (
                  <ConditionCard 
                    key={condition.id} 
                    condition={condition} 
                    index={index} 
                    onClick={openDrawer}
                  />
                ))
              ) : (
                <div className="empty-state">
                  <span className="empty-emoji">🔍</span>
                  <div className="empty-title">No conditions found</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Try a different search or filter combination.</div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <ConditionDrawer 
        condition={currentCondition} 
        isOpen={isDrawerOpen} 
        onClose={closeDrawer} 
      />
    </div>
  );
}
