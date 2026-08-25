import React, { useState, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useConditions, Condition } from '../../hooks/useConditions';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import './PainConditions.css';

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

const ZONE_LABELS: Record<string, string> = {
  all: 'All Conditions',
  upper: 'Neck & Shoulders',
  arm: 'Arms & Hands',
  back: 'Back',
  hip: 'Hips & Legs',
  eye: 'Eyes & Head',
  internal: 'Internal',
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

  const navigate = useNavigate();
  const conditions = allConditions.data || [];

  const handleZoneClick = (zone: string) => {
    setActiveZone(activeZone === zone ? 'all' : zone);
  };

  const handleSevClick = (sev: string) => {
    setActiveSev(activeSev === sev ? 'all' : sev);
  };

  const handleResetFilters = () => {
    setActiveZone('all');
    setActiveSev('all');
    setSearchQ('');
  };

  // Calculate counts dynamically from loaded API conditions taking into account severity & search
  const counts = useMemo(() => {
    const base = conditions.filter(c => {
      const sevOk = activeSev === 'all' || c.severity === activeSev;
      const searchLower = searchQ.toLowerCase().trim();
      const qOk = !searchLower || 
        c.name.toLowerCase().includes(searchLower) || 
        (c.medical_alias && c.medical_alias.toLowerCase().includes(searchLower)) || 
        (c.tags && c.tags.some(t => t.toLowerCase().includes(searchLower))) || 
        (c.short_cause && c.short_cause.toLowerCase().includes(searchLower)) ||
        (c.description && c.description.toLowerCase().includes(searchLower));
      return sevOk && qOk;
    });

    return {
      all: base.length,
      eye: base.filter(c => c.category === 'eye' || c.body_region === 'eye').length,
      upper: base.filter(c => c.category === 'upper' || c.body_region === 'upper').length,
      arm: base.filter(c => c.category === 'arm' || c.body_region === 'arm').length,
      back: base.filter(c => c.category === 'back' || c.body_region === 'back').length,
      hip: base.filter(c => c.category === 'hip' || c.body_region === 'hip').length,
      internal: base.filter(c => c.category === 'internal' || c.body_region === 'internal').length,
    };
  }, [conditions, activeSev, searchQ]);

  const stats = useMemo(() => {
    const base = conditions.filter(c => {
      const catOk = activeZone === 'all' || c.category === activeZone || c.body_region === activeZone;
      const searchLower = searchQ.toLowerCase().trim();
      const qOk = !searchLower || 
        c.name.toLowerCase().includes(searchLower) || 
        (c.medical_alias && c.medical_alias.toLowerCase().includes(searchLower)) || 
        (c.tags && c.tags.some(t => t.toLowerCase().includes(searchLower))) || 
        (c.short_cause && c.short_cause.toLowerCase().includes(searchLower)) ||
        (c.description && c.description.toLowerCase().includes(searchLower));
      return catOk && qOk;
    });

    return {
      all: base.length,
      high: base.filter(c => c.severity === 'high').length,
      medium: base.filter(c => c.severity === 'medium').length,
      low: base.filter(c => c.severity === 'low').length,
    };
  }, [conditions, activeZone, searchQ]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
  };

  const getRgbValue = (hex: string): string => {
    const h = hex.toLowerCase();
    if (h === '#c8f135' || h.includes('lime')) return 'var(--lime-rgb)';
    if (h === '#35f1c8' || h.includes('teal')) return 'var(--teal-rgb)';
    if (h === '#f1358c' || h.includes('pink')) return 'var(--pink-rgb)';
    if (h === '#f1a935' || h.includes('orange')) return 'var(--orange-rgb)';
    if (h === '#8c35f1' || h.includes('plum')) return 'var(--plum-rgb)';
    if (h === '#358cf1' || h.includes('blue')) return 'var(--blue-rgb)';
    return 'var(--lime-rgb)';
  };

  const filteredConditions = useMemo(() => {
    return conditions.filter(c => {
      const catOk = activeZone === 'all' || c.category === activeZone || c.body_region === activeZone;
      const sevOk = activeSev === 'all' || c.severity === activeSev;
      const searchLower = searchQ.toLowerCase().trim();
      const qOk = !searchLower || 
        c.name.toLowerCase().includes(searchLower) || 
        (c.medical_alias && c.medical_alias.toLowerCase().includes(searchLower)) || 
        (c.tags && c.tags.some(t => t.toLowerCase().includes(searchLower))) || 
        (c.short_cause && c.short_cause.toLowerCase().includes(searchLower)) ||
        (c.description && c.description.toLowerCase().includes(searchLower));
      return catOk && sevOk && qOk;
    });
  }, [conditions, activeZone, activeSev, searchQ]);

  const openDrawer = (slug?: string, id?: string) => {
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

  const handleUntrack = (e: React.MouseEvent, conditionId: string) => {
    e.stopPropagation();
    const ucId = getUserConditionId(conditionId);
    if (ucId) {
      untrackCondition.mutate(ucId);
    }
  };

  const springToken = {
    type: 'spring' as const,
    stiffness: 260,
    damping: 24
  };

  // Stagger variants for condition cards
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.04
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 100, damping: 15 } },
    hover: { 
      y: -4, 
      scale: 1.03, 
      borderColor: 'rgba(255, 255, 255, 0.14)',
      boxShadow: '0 20px 56px rgba(0, 0, 0, .4), 0 0 0 1px rgba(255,255,255,0.06)',
      transition: springToken
    }
  };

  // Milestone Badge wiggle animation props (only animate on direct hover)
  const emojiWiggleProps = {
    whileHover: { scale: 1.2, rotate: [0, -10, 10, 0] },
    transition: { duration: 0.4 }
  };

  const dotScaleProps = {
    whileHover: { scale: 1.2 },
    transition: { duration: 0.4 }
  };

  const tabVariants = {
    hover: { 
      scale: 1.04,
      transition: springToken
    }
  };

  const pillVariants = {
    hover: { 
      scale: 1.05,
      transition: springToken
    }
  };

  const sevBtnVariants = {
    hover: { 
      scale: 1.05,
      transition: springToken
    }
  };

  const solItemVariants = {
    hover: { 
      y: -2,
      transition: springToken
    }
  };

  const exMiniCardVariants = {
    hover: { 
      y: -2,
      transition: springToken
    }
  };

  // Find active region details
  const activeCondition = conditions.find(c => c.category === activeZone);
  const activeRegionColor = activeCondition ? activeCondition.accent_color : 'var(--accent)';

  return (
    <div className="content pain-conditions-page">
      {/* BODY MAP PANEL */}
      <div className="body-map-panel">
        <div 
          className="map-card glow-card border-sweep"
          onMouseMove={handleMouseMove}
          style={{ '--c-rgb': 'var(--lime-rgb)' } as React.CSSProperties}
        >
          <div className="map-header">
            <div>
              <div className="map-title">Body Map</div>
              <div className="map-sub">Click a zone to filter conditions</div>
            </div>
            <div className="map-hint">
              <div className="map-hint-dot" style={{ backgroundColor: activeRegionColor }}></div> Interactive
            </div>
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

              <g 
                className={`body-zone ${activeZone === 'eye' ? 'selected' : ''}`} 
                onClick={() => handleZoneClick('eye')}
                tabIndex={0}
                role="button"
                aria-label={`Filter by Eyes, ${counts.eye} conditions`}
                aria-pressed={activeZone === 'eye'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneClick('eye'); } }}
                style={{ '--zone-glow': '#8C35F1' } as React.CSSProperties}
              >
                <ellipse cx="100" cy="30" rx="22" ry="26" className="zone-fill" fill="#8C35F1"/>
                <circle cx="100" cy="30" r="28" stroke="#8C35F1" className="hotspot-ring"/>
                <text x="100" y="27" className="zone-label">Eyes</text>
                <text x="100" y="37" className="zone-count">{counts.eye} conditions</text>
              </g>
              <g 
                className={`body-zone ${activeZone === 'upper' ? 'selected' : ''}`} 
                onClick={() => handleZoneClick('upper')}
                tabIndex={0}
                role="button"
                aria-label={`Filter by Neck & Shoulders, ${counts.upper} conditions`}
                aria-pressed={activeZone === 'upper'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneClick('upper'); } }}
                style={{ '--zone-glow': '#F1358C' } as React.CSSProperties}
              >
                <rect x="60" y="50" width="80" height="55" rx="10" className="zone-fill" fill="#F1358C"/>
                <rect x="60" y="50" width="80" height="55" rx="10" stroke="#F1358C" className="hotspot-ring"/>
                <text x="100" y="78" className="zone-label">Neck & Shoulders</text>
                <text x="100" y="90" className="zone-count">{counts.upper} conditions</text>
              </g>
              <g 
                className={`body-zone ${activeZone === 'arm' ? 'selected' : ''}`} 
                onClick={() => handleZoneClick('arm')}
                tabIndex={0}
                role="button"
                aria-label={`Filter by Arms & Hands, ${counts.arm} conditions`}
                aria-pressed={activeZone === 'arm'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneClick('arm'); } }}
                style={{ '--zone-glow': '#F1A935' } as React.CSSProperties}
              >
                <rect x="33" y="53" width="39" height="107" rx="10" className="zone-fill" fill="#F1A935"/>
                <rect x="128" y="53" width="39" height="107" rx="10" className="zone-fill" fill="#F1A935"/>
                <text x="52" y="100" className="zone-label" style={{fontSize:'7px'}}>Arm</text>
                <text x="147" y="100" className="zone-label" style={{fontSize:'7px'}}>Arm</text>
                <text x="52" y="110" className="zone-count" style={{fontSize:'7px'}}>{counts.arm} cond.</text>
                <text x="147" y="110" className="zone-count" style={{fontSize:'7px'}}>{counts.arm} cond.</text>
              </g>
              <g 
                className={`body-zone ${activeZone === 'back' ? 'selected' : ''}`} 
                onClick={() => handleZoneClick('back')}
                tabIndex={0}
                role="button"
                aria-label={`Filter by Back & Core, ${counts.back} conditions`}
                aria-pressed={activeZone === 'back'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneClick('back'); } }}
                style={{ '--zone-glow': '#358CF1' } as React.CSSProperties}
              >
                <rect x="68" y="104" width="64" height="118" rx="8" className="zone-fill" fill="#358CF1"/>
                <rect x="68" y="104" width="64" height="118" rx="8" stroke="#358CF1" className="hotspot-ring"/>
                <text x="100" y="158" className="zone-label">Back & Core</text>
                <text x="100" y="170" className="zone-count">{counts.back} conditions</text>
              </g>
              <g 
                className={`body-zone ${activeZone === 'hip' ? 'selected' : ''}`} 
                onClick={() => handleZoneClick('hip')}
                tabIndex={0}
                role="button"
                aria-label={`Filter by Hips & Legs, ${counts.hip} conditions`}
                aria-pressed={activeZone === 'hip'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleZoneClick('hip'); } }}
                style={{ '--zone-glow': '#C8F135' } as React.CSSProperties}
              >
                <rect x="70" y="215" width="60" height="185" rx="8" className="zone-fill" fill="#C8F135"/>
                <rect x="70" y="215" width="60" height="185" rx="8" stroke="#C8F135" className="hotspot-ring"/>
                <text x="100" y="308" className="zone-label">Hips & Legs</text>
                <text x="100" y="320" className="zone-count">{counts.hip} conditions</text>
              </g>
            </svg>
          </div>

          <div className="region-pills">
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'all' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('all')}
            >
              {activeZone === 'all' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(255,255,255,0.15)', background: 'rgba(255, 255, 255, 0.06)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: 'var(--text)', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>All zones</span>
            </motion.button>
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'eye' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('eye')}
            >
              {activeZone === 'eye' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(140, 53, 241, 0.35)', background: 'rgba(140, 53, 241, 0.08)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: '#8C35F1', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>Eyes</span>
            </motion.button>
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'upper' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('upper')}
            >
              {activeZone === 'upper' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(241, 53, 140, 0.35)', background: 'rgba(241, 53, 140, 0.08)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: '#F1358C', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>Neck</span>
            </motion.button>
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'arm' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('arm')}
            >
              {activeZone === 'arm' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(241, 169, 53, 0.35)', background: 'rgba(241, 169, 53, 0.08)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: '#F1A935', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>Arms</span>
            </motion.button>
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'back' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('back')}
            >
              {activeZone === 'back' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(53, 140, 241, 0.35)', background: 'rgba(53, 140, 241, 0.08)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: '#358CF1', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>Back</span>
            </motion.button>
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'hip' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('hip')}
            >
              {activeZone === 'hip' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(200, 241, 53, 0.35)', background: 'rgba(200, 241, 53, 0.08)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: '#C8F135', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>Legs</span>
            </motion.button>
            <motion.button 
              variants={pillVariants}
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              className={`reg-pill ${activeZone === 'internal' ? 'active' : ''}`} 
              onClick={() => handleZoneClick('internal')}
            >
              {activeZone === 'internal' && (
                <motion.div 
                  layoutId="activeZonePill" 
                  className="active-pill-bg"
                  style={{ borderColor: 'rgba(53, 241, 200, 0.35)', background: 'rgba(53, 241, 200, 0.08)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <motion.div className="rp-dot" {...dotScaleProps} style={{background: '#35F1C8', position: 'relative', zIndex: 1}}></motion.div> 
              <span style={{ position: 'relative', zIndex: 1 }}>Internal</span>
            </motion.button>
          </div>

          {/* Mini stats */}
          <div className="stats-row">
            <div 
              className={`mini-stat ${activeSev === 'high' ? 'active-stat' : ''}`}
              onClick={() => handleSevClick(activeSev === 'high' ? 'all' : 'high')}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
              role="button"
              tabIndex={0}
              aria-label={`Filter by High Risk (${stats.high})`}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSevClick(activeSev === 'high' ? 'all' : 'high'); } }}
            >
              <div className="mini-val" style={{color: 'var(--accent3, #F1358C)'}}>{stats.high}</div>
              <div className="mini-label">High Risk</div>
            </div>
            <div 
              className={`mini-stat ${activeSev === 'medium' ? 'active-stat' : ''}`}
              onClick={() => handleSevClick(activeSev === 'medium' ? 'all' : 'medium')}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
              role="button"
              tabIndex={0}
              aria-label={`Filter by Moderate (${stats.medium})`}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSevClick(activeSev === 'medium' ? 'all' : 'medium'); } }}
            >
              <div className="mini-val" style={{color: 'var(--accent4, #F1A935)'}}>{stats.medium}</div>
              <div className="mini-label">Moderate</div>
            </div>
            <div 
              className={`mini-stat ${activeSev === 'low' ? 'active-stat' : ''}`}
              onClick={() => handleSevClick(activeSev === 'low' ? 'all' : 'low')}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
              role="button"
              tabIndex={0}
              aria-label={`Filter by Preventable (${stats.low})`}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSevClick(activeSev === 'low' ? 'all' : 'low'); } }}
            >
              <div className="mini-val" style={{color: 'var(--accent, #C8F135)'}}>{stats.low}</div>
              <div className="mini-label">Preventable</div>
            </div>
          </div>
        </div>

        {/* Your pain profile card */}
        <motion.div 
          className="map-card glow-card border-sweep" 
          onMouseMove={handleMouseMove}
          whileHover="hover"
          style={{ padding: '18px 20px', '--c-rgb': 'var(--lime-rgb)' } as React.CSSProperties}
        >
          <div style={{fontFamily: 'var(--fd)', fontWeight: 700, fontSize: '.9rem', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px'}}>
            <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>🩺</motion.span> Your Pain Profile
          </div>
          <div style={{fontSize: '.73rem', color: 'var(--muted)', marginBottom: '14px'}}>Based on your onboarding answers</div>
          <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
            {userConditions.data && userConditions.data.length > 0 ? (
              userConditions.data.map(uc => {
                const matchedCondition = conditions.find(c => c.id === uc.condition_id);
                if (!matchedCondition) return null;
                return (
                  <div key={uc.id} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '.78rem'}}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>
                        {matchedCondition.icon || '😣'}
                      </motion.span>
                      {matchedCondition.name}
                    </span>
                    <span style={{color: matchedCondition.accent_color, fontWeight: 600}}>
                      {uc.severity === 'high' ? 'Active' : uc.severity === 'medium' ? 'Moderate' : 'Improving ↓'}
                    </span>
                  </div>
                );
              })
            ) : (
              <div style={{fontSize: '.75rem', color: 'var(--muted)', textAlign: 'center', padding: '8px 0'}}>
                No tracked conditions yet. Track conditions below to build your profile.
              </div>
            )}
          </div>
          <motion.button 
            whileHover="hover"
            className="tb-btn profile-cta" 
            style={{width: '100%', justifyContent: 'center', marginTop: '12px', fontSize: '.75rem'}}
            onClick={() => {
              const element = document.querySelector('.right-panel');
              if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            Edit Pain Profile 
            <motion.span 
              variants={{
                hover: { x: 4, transition: springToken }
              }} 
              className="cta-arrow"
              style={{ display: 'inline-block', marginLeft: '4px' }}
            >
              →
            </motion.span>
          </motion.button>
        </motion.div>
      </div>

      {/* RIGHT PANEL */}
      <div className={`right-panel ${drawerConditionSlug ? 'drawer-open' : ''}`}>
        {/* Filters */}
        <div className="filter-bar">
          <motion.div whileHover="hover" className="search-wrap">
            <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', zIndex: 3 }}>
              <motion.span 
                {...emojiWiggleProps} 
                style={{ display: 'inline-block', cursor: 'text' }}
                onClick={() => {
                  const input = document.querySelector('.search-input') as HTMLInputElement;
                  if (input) input.focus();
                }}
              >
                🔍
              </motion.span>
            </div>
            <input 
              className="search-input" 
              type="text" 
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search conditions, symptoms, body parts…" 
            />
          </motion.div>
          <div className="sev-filter">
            <motion.button 
              variants={sevBtnVariants}
              whileHover="hover" 
              whileTap={{ scale: 0.95 }} 
              className={`sev-btn ${activeSev === 'all' ? 'active-all' : ''}`} 
              onClick={() => handleSevClick('all')}
              role="tab"
              aria-selected={activeSev === 'all'}
            >
              All
            </motion.button>
            <motion.button 
              variants={sevBtnVariants}
              whileHover="hover" 
              whileTap={{ scale: 0.95 }} 
              className={`sev-btn ${activeSev === 'high' ? 'active-high' : ''}`} 
              onClick={() => handleSevClick('high')}
              role="tab"
              aria-selected={activeSev === 'high'}
            >
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block', marginRight: '4px' }}>🔴</motion.span> High ({stats.high})
            </motion.button>
            <motion.button 
              variants={sevBtnVariants}
              whileHover="hover" 
              whileTap={{ scale: 0.95 }} 
              className={`sev-btn ${activeSev === 'medium' ? 'active-med' : ''}`} 
              onClick={() => handleSevClick('medium')}
              role="tab"
              aria-selected={activeSev === 'medium'}
            >
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block', marginRight: '4px' }}>🟡</motion.span> Medium ({stats.medium})
            </motion.button>
            <motion.button 
              variants={sevBtnVariants}
              whileHover="hover" 
              whileTap={{ scale: 0.95 }} 
              className={`sev-btn ${activeSev === 'low' ? 'active-low' : ''}`} 
              onClick={() => handleSevClick('low')}
              role="tab"
              aria-selected={activeSev === 'low'}
            >
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block', marginRight: '4px' }}>🟢</motion.span> Low ({stats.low})
            </motion.button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="cat-tabs">
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-all ${activeZone === 'all' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('all')}
          >
            {activeZone === 'all' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(255, 255, 255, 0.14)', background: 'rgba(255, 255, 255, 0.07)', boxShadow: '0 0 16px rgba(255, 255, 255, 0.06)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>🔥</motion.span>
              All
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.all}</span>
          </motion.button>
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-upper ${activeZone === 'upper' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('upper')}
          >
            {activeZone === 'upper' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(241, 53, 140, 0.25)', background: 'rgba(241, 53, 140, 0.08)', boxShadow: '0 0 16px rgba(241, 53, 140, 0.12)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>🦒</motion.span>
              Neck & Shoulders
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.upper}</span>
          </motion.button>
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-arm ${activeZone === 'arm' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('arm')}
          >
            {activeZone === 'arm' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(241, 169, 53, 0.25)', background: 'rgba(241, 169, 53, 0.08)', boxShadow: '0 0 16px rgba(241, 169, 53, 0.12)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>✋</motion.span>
              Arms & Hands
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.arm}</span>
          </motion.button>
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-back ${activeZone === 'back' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('back')}
          >
            {activeZone === 'back' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(53, 140, 241, 0.25)', background: 'rgba(53, 140, 241, 0.08)', boxShadow: '0 0 16px rgba(53, 140, 241, 0.12)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>🔵</motion.span>
              Back
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.back}</span>
          </motion.button>
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-hip ${activeZone === 'hip' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('hip')}
          >
            {activeZone === 'hip' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(200, 241, 53, 0.25)', background: 'rgba(200, 241, 53, 0.08)', boxShadow: '0 0 16px rgba(200, 241, 53, 0.12)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>🦵</motion.span>
              Hips & Legs
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.hip}</span>
          </motion.button>
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-eye ${activeZone === 'eye' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('eye')}
          >
            {activeZone === 'eye' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(140, 53, 241, 0.25)', background: 'rgba(140, 53, 241, 0.08)', boxShadow: '0 0 16px rgba(140, 53, 241, 0.12)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>👁️</motion.span>
              Eyes & Head
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.eye}</span>
          </motion.button>
          <motion.button 
            variants={tabVariants}
            whileHover="hover"
            whileTap={{ scale: 0.97 }} 
            transition={{ duration: 0.2 }}
            className={`cat-tab ct-internal ${activeZone === 'internal' ? 'active' : ''}`} 
            onClick={() => handleZoneClick('internal')}
          >
            {activeZone === 'internal' && (
              <motion.div 
                layoutId="activeCatTab" 
                className="active-cat-bg"
                style={{ borderColor: 'rgba(53, 241, 200, 0.25)', background: 'rgba(53, 241, 200, 0.08)', boxShadow: '0 0 16px rgba(53, 241, 200, 0.12)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <motion.span {...emojiWiggleProps} style={{ display: 'inline-block' }}>🫁</motion.span>
              Internal
            </span> 
            <span className="ct-count" style={{ position: 'relative', zIndex: 1 }}>{counts.internal}</span>
          </motion.button>
        </div>

        <div className="grid-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div className="grid-title">
              {ZONE_LABELS[activeZone || 'all'] || 'Conditions'}
              {activeSev !== 'all' && (
                <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--muted)', marginLeft: '8px' }}>
                  ({activeSev === 'high' ? 'High Risk' : activeSev === 'medium' ? 'Moderate' : 'Preventable'})
                </span>
              )}
            </div>
            <div className="grid-count">{filteredConditions.length} condition{filteredConditions.length === 1 ? '' : 's'}</div>
          </div>

          {(activeZone !== 'all' || activeSev !== 'all' || searchQ.trim() !== '') && (
            <button
              onClick={handleResetFilters}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted, #9AA0AE)',
                padding: '6px 14px',
                borderRadius: '100px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              Reset Filters ✕
            </button>
          )}
        </div>

        <motion.div 
          className="cond-grid"
          variants={containerVariants}
          initial="hidden"
          animate="show"
          key={activeZone + activeSev + searchQ + (allConditions.isLoading ? '-loading' : '-loaded')}
        >
          {allConditions.isLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="cond-skeleton-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="skeleton-shimmer skeleton-circle"></div>
                  <div className="skeleton-shimmer skeleton-badge"></div>
                </div>
                <div className="skeleton-shimmer skeleton-title" style={{ marginTop: '8px' }}></div>
                <div className="skeleton-shimmer skeleton-text" style={{ width: '90%' }}></div>
                <div className="skeleton-shimmer skeleton-text" style={{ width: '40%' }}></div>
                <div className="skeleton-tags">
                  <div className="skeleton-shimmer skeleton-tag"></div>
                  <div className="skeleton-shimmer skeleton-tag"></div>
                </div>
                <div className="skeleton-footer">
                  <div className="skeleton-shimmer skeleton-text" style={{ width: '40%', height: '10px' }}></div>
                  <div className="skeleton-shimmer skeleton-btn"></div>
                </div>
              </div>
            ))
          ) : filteredConditions.length === 0 ? (
            <div className="empty-state">
              <motion.span 
                className="empty-emoji"
                whileHover={{ scale: 1.2, rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.4 }}
                style={{ display: 'inline-block' }}
              >
                🔍
              </motion.span>
              <div className="empty-title">No conditions found</div>
              <div style={{fontSize: '.8rem', color: 'var(--muted)'}}>Try a different search or filter combination.</div>
            </div>
          ) : (
            filteredConditions.map((c) => {
              const color = c.accent_color || 'var(--accent)';
              const tracked = isTracking(c.id);
              const isSelected = drawerConditionSlug === c.slug;

              return (
                <motion.div 
                  key={c.id} 
                  variants={itemVariants}
                  whileHover="hover"
                  whileTap={{ scale: 0.98 }}
                  className={`cond-card glow-card border-sweep ${isSelected ? 'selected' : ''}`}
                  onClick={() => openDrawer(c.slug, c.id)}
                  onMouseMove={handleMouseMove}
                  style={{ 
                    '--c': color,
                    '--c-rgb': getRgbValue(color)
                  } as React.CSSProperties}
                >
                  <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: color, opacity: .5}}></div>
                  <div className="cond-top">
                    <motion.span className="cond-emoji" {...emojiWiggleProps} style={{ display: 'inline-block' }}>{c.icon || '😣'}</motion.span>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {tracked && (
                        <span className="cond-sev" style={{ background: 'rgba(255, 255, 255, 0.06)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                          <motion.span {...emojiWiggleProps} style={{ display: 'inline-block', marginRight: '4px' }}>✓</motion.span> Tracked
                        </span>
                      )}
                      <span className={`cond-sev ${SEV_CLASS[c.severity] || 'sev-med'}`}>
                        <motion.span {...emojiWiggleProps} style={{ display: 'inline-block', marginRight: '4px' }}>
                          {c.severity === 'high' ? '🔴' : c.severity === 'low' ? '🟢' : '🟡'}
                        </motion.span>
                        {c.severity === 'high' ? 'High Risk' : c.severity === 'low' ? 'Preventable' : 'Moderate'}
                      </span>
                    </div>
                  </div>
                  <div className="cond-body" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 60px)' }}>
                    <span className="cond-cat-badge" style={{color: color}}>{c.category_label}</span>
                    <div className="cond-name">{c.name}</div>
                    {c.medical_alias && <div style={{fontSize: '.7rem', color: 'var(--muted)', marginBottom: '8px', fontStyle: 'italic'}}>{c.medical_alias}</div>}
                    <div className="cond-cause">{(c.short_cause || c.description || '').slice(0, 100)}…</div>
                    {c.tags && (
                      <div className="cond-tags" style={{ marginTop: 'auto', marginBottom: '12px' }}>
                        {c.tags.slice(0, 3).map(t => <span key={t} className="cond-tag">{t}</span>)}
                      </div>
                    )}
                    <div className="cond-footer" onClick={(e) => e.stopPropagation()}>
                      <div className="cond-ex-count">
                        <div className="cond-ex-dot" style={{ backgroundColor: color }}></div>
                        {c.exercise_count || 0} targeted exercises
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {tracked ? (
                          <button className="btn-remove" onClick={(e) => handleUntrack(e, c.id)}>Remove</button>
                        ) : (
                          <button className="btn-track" onClick={(e) => openTrackModal(e, c)}>Track This</button>
                        )}
                        <button className="cond-detail-btn" onClick={() => openDrawer(c.slug, c.id)}>Full details →</button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </motion.div>
      </div>

      {/* DRAWER */}
      <AnimatePresence>
        {drawerConditionSlug && (
          <motion.div 
            className="drawer-overlay open"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) closeDrawer(); }}
          >
            <motion.div 
              className="drawer"
              initial={{ x: 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              style={{ 
                '--d-c-rgb': drawerCondition.data?.accent_color ? getRgbValue(drawerCondition.data.accent_color) : 'var(--lime-rgb)'
              } as React.CSSProperties}
            >
              {drawerCondition.data ? (
                <>
                  <div className="drawer-hero">
                    <motion.div 
                      className="drawer-close" 
                      onClick={closeDrawer}
                      whileHover={{ scale: 1.2, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      transition={springToken}
                    >
                      ✕
                    </motion.div>
                    <motion.span 
                      className="drawer-emoji"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      whileHover={{ scale: 1.2, rotate: [0, -10, 10, 0] }}
                      transition={{ 
                        scale: { delay: 0.15, type: 'spring' },
                        rotate: { duration: 0.4 }
                      }}
                      style={{ display: 'inline-block' }}
                    >
                      {drawerCondition.data.icon || '😣'}
                    </motion.span>
                    <div className="drawer-cat" style={{ color: drawerCondition.data.accent_color }}>
                      {drawerCondition.data.category_label}
                    </div>
                    <div className="drawer-title">{drawerCondition.data.name}</div>
                    <div className="drawer-badges">
                      <span className={`dbadge dbadge-sev-${drawerCondition.data.severity}`}>
                        <motion.span 
                          {...emojiWiggleProps} 
                          style={{ display: 'inline-block', marginRight: '4px' }}
                        >
                          {drawerCondition.data.severity === 'high' ? '🔴' : drawerCondition.data.severity === 'low' ? '🟢' : '🟡'}
                        </motion.span>
                        {drawerCondition.data.severity === 'high' ? 'High Risk' : drawerCondition.data.severity === 'low' ? 'Preventable' : 'Moderate'}
                      </span>
                      <span className="dbadge dbadge-pos">{drawerCondition.data.category_label}</span>
                      {drawerCondition.data.medical_alias && <span className="dbadge dbadge-pos" style={{fontStyle: 'italic'}}>{drawerCondition.data.medical_alias}</span>}
                    </div>
                  </div>
                  <div className="drawer-body">
                    {drawerCondition.data.stats && (
                      <div className="stat-strip">
                        {drawerCondition.data.stats.map((s, i) => (
                          <div key={i} className="strip-item">
                            <div className="strip-val" style={{color: drawerCondition.data.accent_color}}>{s.val}</div>
                            <div className="strip-label">{s.label}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="drawer-section">
                      <div className="ds-title">Description</div>
                      <div className="cause-box" dangerouslySetInnerHTML={{__html: DOMPurify.sanitize(drawerCondition.data.full_cause || drawerCondition.data.description || drawerCondition.data.short_cause || '')}} />
                    </div>
                    
                    {drawerCondition.data.solutions && drawerCondition.data.solutions.length > 0 && (
                      <div className="drawer-section">
                        <div className="ds-title">Solutions & Fixes</div>
                        <div className="solution-list">
                          {drawerCondition.data.solutions.map((s: any, i: number) => (
                            <motion.div key={i} variants={solItemVariants} whileHover="hover" className="sol-item">
                              <motion.div className="sol-icon" {...emojiWiggleProps} style={{ display: 'inline-block' }}>{s.icon}</motion.div>
                              <div className="sol-body">
                                <div className="sol-name">{s.name}</div>
                                <div className="sol-desc">{s.desc}</div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {drawerCondition.data.safe_exercises && drawerCondition.data.safe_exercises.length > 0 && (
                      <div className="drawer-section">
                        <div className="ds-title">Safe Exercises</div>
                        <div className="exercises-grid-mini">
                          {drawerCondition.data.safe_exercises.map((e: any, i: number) => (
                            <motion.div key={i} variants={exMiniCardVariants} whileHover="hover" className="ex-mini-card">
                              <motion.div className="ex-mini-emoji" {...emojiWiggleProps} style={{ display: 'inline-block' }}>{e.emoji || '🧘'}</motion.div>
                              <div>
                                <div className="ex-mini-name">{e.name}</div>
                                <div className="ex-mini-dur">⏱ {e.dur || '1m'}</div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                        <motion.button whileHover="hover" className="start-btn" onClick={() => { closeDrawer(); navigate('/exercises'); }}>
                          <motion.span className="start-btn-icon" {...emojiWiggleProps} style={{ display: 'inline-block', marginRight: '6px' }}>▶</motion.span> Start Relief Plan (90 sec)
                        </motion.button>
                      </div>
                    )}
  
                    {drawerCondition.data.blocked_exercises && drawerCondition.data.blocked_exercises.length > 0 && (
                      <div className="drawer-section">
                        <div className="ds-title">Blocked Exercises (Avoid)</div>
                        <motion.div whileHover="hover" className="warning-box">
                          <motion.div className="warn-icon" {...emojiWiggleProps} style={{ display: 'inline-block' }}>🚫</motion.div>
                          <div>
                            Avoid: {drawerCondition.data.blocked_exercises.map((e: any) => e.name).join(', ')}
                          </div>
                        </motion.div>
                      </div>
                    )}
 
                    {drawerCondition.data.warning_text && (
                      <div className="drawer-section">
                        <div className="ds-title">When to See a Doctor</div>
                        <motion.div whileHover="hover" className="warning-box">
                          <motion.div className="warn-icon" {...emojiWiggleProps} style={{ display: 'inline-block' }}>⚕️</motion.div>
                          <div>{drawerCondition.data.warning_text}</div>
                        </motion.div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div style={{padding: '40px', textAlign: 'center', color: 'var(--muted)'}}>Loading details...</div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TRACK MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            className="modal-overlay open"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}
          >
            <motion.div 
              className="modal-content"
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
            >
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
