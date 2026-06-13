import React, { useState, useEffect } from 'react';
import './ExerciseLibrary.css';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import QuickStats from './components/QuickStats';
import ExerciseFilter from './components/ExerciseFilter';
import ExerciseCard from './components/ExerciseCard';
import ExerciseModal from './components/ExerciseModal';
import { EXERCISES } from './exerciseData';

export default function ExerciseLibrary() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('micromove_favs');
    return saved ? new Set(JSON.parse(saved)) : new Set([2, 6, 12]);
  });
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Persistence for favorites
  useEffect(() => {
    localStorage.setItem('micromove_favs', JSON.stringify([...favorites]));
  }, [favorites]);

  const toggleFavorite = (id) => {
    const newFavs = new Set(favorites);
    if (newFavs.has(id)) {
      newFavs.delete(id);
    } else {
      newFavs.add(id);
    }
    setFavorites(newFavs);
  };

  const filteredExercises = EXERCISES.filter(ex => {
    const categoryMatch = selectedCategory === 'all' || ex.cat === selectedCategory;
    const difficultyMatch = selectedDifficulty === 'all' || ex.diff === parseInt(selectedDifficulty);
    const searchMatch = !searchQuery || 
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.pain.toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatch && difficultyMatch && searchMatch;
  });

  const openExercise = (exercise) => {
    setSelectedExercise(exercise);
    setIsModalOpen(true);
  };

  const handleRandomBreak = () => {
    const pool = filteredExercises.length > 0 ? filteredExercises : EXERCISES;
    const random = pool[Math.floor(Math.random() * pool.length)];
    openExercise(random);
  };

  return (
    <div className="exercise-layout">
      <Cursor />
      <AppSidebar />

      <main className="ex-main">
        <header className="ex-topbar">
          <div>
            <h1>Exercise Library</h1>
            <p>{EXERCISES.length} exercises · 6 categories · No equipment needed</p>
          </div>
          <div className="ex-topbar-right">
            <div className="ex-search">
              <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>🔍</span>
              <input 
                type="text" 
                placeholder="Search exercises…" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="ex-rand-btn" onClick={handleRandomBreak}>
              🎲 Random Break
            </button>
          </div>
        </header>

        <section className="ex-content">
          <QuickStats />
          
          <ExerciseFilter 
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            selectedDifficulty={selectedDifficulty}
            onDifficultyChange={setSelectedDifficulty}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            resultCount={filteredExercises.length}
          />

          <div className="ex-grid">
            {filteredExercises.length > 0 ? (
              filteredExercises.map((ex) => (
                <ExerciseCard 
                  key={ex.id}
                  exercise={ex}
                  onStart={openExercise}
                  isFavorite={favorites.has(ex.id)}
                  toggleFavorite={toggleFavorite}
                />
              ))
            ) : (
              <div className="ex-empty">
                <div className="ex-empty-icon">🔍</div>
                <div className="ex-empty-title">No exercises found</div>
                <div className="ex-empty-sub">Try a different category or search term</div>
              </div>
            )}
          </div>
        </section>
      </main>

      {selectedExercise && (
        <ExerciseModal 
          exercise={selectedExercise}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onNext={() => {
            const others = EXERCISES.filter(e => e.id !== selectedExercise.id);
            const next = others[Math.floor(Math.random() * others.length)];
            setSelectedExercise(next);
          }}
        />
      )}
    </div>
  );
}
