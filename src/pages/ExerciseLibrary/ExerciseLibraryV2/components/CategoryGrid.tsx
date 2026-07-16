import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { buttonHover, clickActive, staggerContainer, staggerItem } from '../../../../lib/motionTokens'

interface Category {
  id: string
  slug: string
  name: string
  icon: string
  theme_color?: string
}

interface CategoryGridProps {
  categories: Category[]
  activeCategory: string
  onSelectCategory: (slug: string) => void
}

// ── SVG Icons from Mockup Reference ──
const figureIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18">
    <circle cx="12" cy="4.5" r="2"/>
    <path d="M12 7v6M12 9l-4 3M12 9l4 3M12 13l-3 7M12 13l3 7"/>
  </svg>
)

const eyeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18">
    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/>
    <circle cx="12" cy="12" r="2.5"/>
  </svg>
)

const breathIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18">
    <path d="M9 4a3 3 0 110 6H4M15 8a3 3 0 110 6H4M12 18a3 3 0 100-6H4"/>
  </svg>
)

function getCategoryIcon(slug: string, fallbackEmoji: string) {
  if (slug === 'breathing-mindset') return breathIcon
  if (slug === 'eyes-focus') return eyeIcon
  if (slug.includes('back') || slug.includes('posture') || slug.includes('full') || slug.includes('hips') || slug.includes('legs') || slug.includes('shoulders') || slug.includes('wrist')) {
    return figureIcon
  }
  return <span style={{ fontSize: '1.1rem' }}>{fallbackEmoji}</span>
}

const categoryImages: Record<string, string> = {
  'neck-upper-back': 'neck-zone.png',
  'lower-back-core': 'lumbar-spine-and-lower-back.png',
  'shoulders-chest': 'both-shoulder-joints.png',
  'wrists-forearms': 'wristsand-forearms.png',
  'hips-hip-flexors': 'pelvic-and-hip.png',
  'legs-ankles': 'upper-and-lower-legs.png',
  'eyes-focus': 'head-zone.png',
  'breathing-mindset': 'exercise-box-breathing.png',
  'full-body-flow': 'body-diagram-front.png',
  'posture-reset': 'body-diagram-back.png'
}

export default function CategoryGrid({
  categories,
  activeCategory,
  onSelectCategory
}: CategoryGridProps) {
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({})

  return (
    <motion.div
      className="el-v2-cat-row"
      variants={staggerContainer}
      initial="hidden"
      animate="show"
    >
      {categories.map((c) => {
        const isActive = activeCategory === c.slug
        const color = c.theme_color ?? '#C8F135'
        const imageName = categoryImages[c.slug]
        const imageUrl = imageName ? new URL(`../../../../assets/${imageName}`, import.meta.url).href : null
        const hasError = imageErrors[c.id]

        return (
          <motion.div
            key={c.id}
            variants={staggerItem}
            className={`el-v2-cat-card${isActive ? ' active' : ''}`}
            onClick={() => onSelectCategory(isActive ? 'all' : c.slug)}
            whileHover={{
              y: -8,
              scale: 1.03,
              borderColor: color,
              boxShadow: `0 12px 30px ${color}1a, 0 4px 10px ${color}08`
            }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 350, damping: 22 }}
            style={{
              borderColor: isActive ? color : undefined,
              background: isActive ? `${color}14` : undefined,
              cursor: 'pointer'
            }}
          >
            <motion.div
              className="el-v2-cat-ic"
              whileHover={{ scale: 1.15, rotate: 6 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              style={{
                background: isActive ? `${color}22` : `${color}11`,
                color: color,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
              }}
            >
              {imageUrl && !hasError ? (
                <img
                  src={imageUrl}
                  alt={c.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={() => setImageErrors(prev => ({ ...prev, [c.id]: true }))}
                />
              ) : (
                getCategoryIcon(c.slug, c.icon)
              )}
            </motion.div>
            <span>{c.name}</span>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
