import React from 'react';
import { CATEGORIES, DIFFICULTIES } from '../exerciseData';

export default function ExerciseFilter({ 
  selectedCategory, 
  onCategoryChange, 
  selectedDifficulty, 
  onDifficultyChange, 
  searchQuery, 
  onSearchChange,
  resultCount
}) {
  return (
    <div className="filter-bar">
      <input
        className="filter-search"
        type="search"
        placeholder="Search exercises…"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        aria-label="Search exercises"
      />

      <span className="filter-label">Category</span>
      {CATEGORIES.map(cat => (
        <button 
          key={cat.key}
          className={`filter-chip ${cat.cssClass} ${selectedCategory === cat.key ? 'on' : ''}`}
          onClick={() => onCategoryChange(cat.key)}
        >
          {cat.dot && <span className="cat-dot" style={{ background: cat.dot }}></span>}
          {cat.label}
        </button>
      ))}

      <div className="filter-divider"></div>
      
      <span className="filter-label">Difficulty</span>
      <div className="diff-group">
        {DIFFICULTIES.map(diff => (
          <button 
            key={diff.key}
            className={`diff-btn ${selectedDifficulty === diff.key ? 'on' : ''}`}
            onClick={() => onDifficultyChange(diff.key)}
          >
            {diff.label}
          </button>
        ))}
      </div>

      <div className="result-count">
        Showing <span>{resultCount}</span> exercises
      </div>
    </div>
  );
}
