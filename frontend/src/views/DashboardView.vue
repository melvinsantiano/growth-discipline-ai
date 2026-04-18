<template>
  <div class="page fade-in">
    <div class="container">
      <!-- Hero Header -->
      <div class="dashboard-hero">
        <div>
          <h1 class="hero-greeting">Good {{ timeOfDay }}, <span class="hero-name">{{ authStore.user?.username }}</span> 👋</h1>
          <p class="hero-sub">Here's your growth summary for today</p>
        </div>
        <router-link to="/habits/new" class="btn btn-primary btn-lg">
          ➕ Log Habit
        </router-link>
      </div>

      <!-- Stats -->
      <div class="stat-grid mb-24" v-if="stats">
        <div class="stat-card">
          <div class="stat-value">{{ stats.total_logs ?? 0 }}</div>
          <div class="stat-label">Total Logs</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ stats.highest_streak ?? 0 }}🔥</div>
          <div class="stat-label">Best Streak</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ stats.unique_habits ?? 0 }}</div>
          <div class="stat-label">Unique Habits</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ stats.active_days ?? 0 }}</div>
          <div class="stat-label">Active Days</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ stats.categories_used ?? 0 }}</div>
          <div class="stat-label">Categories</div>
        </div>
      </div>

      <!-- Loading stats -->
      <div v-if="statsLoading" class="loading-center">
        <div class="spinner"></div>
        <p>Loading your stats...</p>
      </div>

      <div class="grid-2 gap-24">
        <!-- Recent Habits -->
        <div class="card">
          <div class="flex-between mb-16">
            <h2 class="section-title">📋 Recent Habits</h2>
            <router-link to="/habits" class="btn btn-ghost btn-sm">View All</router-link>
          </div>

          <div v-if="habitsLoading" class="loading-center" style="padding: 30px;">
            <div class="spinner"></div>
          </div>

          <div v-else-if="recentHabits.length === 0" class="empty-state" style="padding: 30px;">
            <div class="empty-icon">🌱</div>
            <h3>No habits yet</h3>
            <p>Start logging your first habit!</p>
          </div>

          <div v-else class="habits-list">
            <div v-for="habit in recentHabits" :key="habit.id" class="habit-item">
              <div class="habit-info">
                <div class="habit-title">{{ habit.title }}</div>
                <div class="habit-meta">
                  <span class="badge badge-purple">{{ habit.category }}</span>
                  <span class="streak-badge">🔥 {{ habit.streak }} day streak</span>
                </div>
              </div>
              <div class="habit-date">{{ formatDate(habit.logged_at) }}</div>
            </div>
          </div>
        </div>

        <!-- Top Habits -->
        <div class="card">
          <div class="flex-between mb-16">
            <h2 class="section-title">🏆 Top Habits</h2>
          </div>

          <div v-if="topHabits.length === 0 && !statsLoading" class="empty-state" style="padding: 30px;">
            <div class="empty-icon">🎯</div>
            <h3>Keep going!</h3>
            <p>Your top habits will appear here.</p>
          </div>

          <div v-else class="top-habits-list">
            <div v-for="(habit, idx) in topHabits" :key="idx" class="top-habit-item">
              <div class="rank-badge" :class="getRankClass(idx)">{{ idx + 1 }}</div>
              <div class="top-habit-info">
                <div class="top-habit-name">{{ habit.title }}</div>
                <div class="top-habit-stats">
                  <span>Best: {{ habit.max_streak }}🔥</span>
                  <span>Logs: {{ habit.total_logs }}</span>
                </div>
              </div>
              <div class="streak-bar">
                <div class="streak-fill" :style="{ width: Math.min((habit.max_streak / maxStreak) * 100, 100) + '%' }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick AI Ask -->
      <div class="card quick-ai mt-24">
        <div class="quick-ai-inner">
          <div>
            <h2 class="section-title">🤖 Quick AI Advice</h2>
            <p style="color: var(--text-muted); font-size: 0.88rem; margin-top: 4px;">Ask your AI coach anything about habits & growth</p>
          </div>
          <router-link to="/ai-coach" class="btn btn-primary">
            💬 Talk to AI Coach →
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()
const stats = ref(null)
const topHabits = ref([])
const recentHabits = ref([])
const statsLoading = ref(true)
const habitsLoading = ref(true)

const timeOfDay = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
})

const maxStreak = computed(() => {
  return Math.max(...topHabits.value.map(h => h.max_streak), 1)
})

function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getRankClass(idx) {
  return ['rank-gold', 'rank-silver', 'rank-bronze'][idx] || 'rank-default'
}

async function fetchStats() {
  try {
    const { data } = await api.get('/habits/stats/summary')
    stats.value = data.stats
    topHabits.value = data.topHabits
  } catch (e) {
    console.error('Stats error', e)
  } finally {
    statsLoading.value = false
  }
}

async function fetchRecentHabits() {
  try {
    const { data } = await api.get('/habits?limit=5')
    recentHabits.value = data.habits
  } catch (e) {
    console.error('Habits error', e)
  } finally {
    habitsLoading.value = false
  }
}

onMounted(() => {
  fetchStats()
  fetchRecentHabits()
})
</script>

<style scoped>
.dashboard-hero {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 32px; gap: 16px; flex-wrap: wrap;
}
.hero-greeting {
  font-family: 'Space Grotesk', sans-serif; font-size: 1.8rem; font-weight: 700;
  color: var(--text-primary);
}
.hero-name { color: var(--accent-primary); }
.hero-sub { color: var(--text-muted); font-size: 0.9rem; margin-top: 4px; }
.section-title { font-family: 'Space Grotesk', sans-serif; font-size: 1rem; font-weight: 700; }
.habits-list { display: flex; flex-direction: column; gap: 12px; }
.habit-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px; background: rgba(255,255,255,0.03); border-radius: var(--radius-md);
  border: 1px solid var(--border); transition: var(--transition);
}
.habit-item:hover { border-color: var(--border-hover); }
.habit-title { font-weight: 600; font-size: 0.9rem; margin-bottom: 6px; }
.habit-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.habit-date { color: var(--text-muted); font-size: 0.78rem; flex-shrink: 0; }
.top-habits-list { display: flex; flex-direction: column; gap: 14px; }
.top-habit-item { display: flex; align-items: center; gap: 12px; }
.rank-badge {
  width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-size: 0.78rem; font-weight: 800; flex-shrink: 0;
}
.rank-gold { background: linear-gradient(135deg, #f9d423, #e65c00); color: #fff; }
.rank-silver { background: linear-gradient(135deg, #bdc3c7, #7f8c8d); color: #fff; }
.rank-bronze { background: linear-gradient(135deg, #d4936a, #a0522d); color: #fff; }
.rank-default { background: rgba(255,255,255,0.08); color: var(--text-muted); }
.top-habit-info { flex: 1; min-width: 0; }
.top-habit-name { font-weight: 600; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.top-habit-stats { display: flex; gap: 12px; font-size: 0.78rem; color: var(--text-muted); margin-top: 3px; }
.streak-bar { width: 60px; height: 4px; background: rgba(255,255,255,0.08); border-radius: 2px; flex-shrink: 0; }
.streak-fill { height: 100%; background: var(--gradient-primary); border-radius: 2px; transition: width 0.8s ease; }
.quick-ai { background: linear-gradient(135deg, rgba(108,99,255,0.1), rgba(168,85,247,0.05)); border-color: rgba(108,99,255,0.2); }
.quick-ai-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
</style>
