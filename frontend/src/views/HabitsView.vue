<template>
  <div class="page fade-in">
    <div class="container">
      <div class="page-header flex-between">
        <div>
          <h1 class="page-title">My Habits ✅</h1>
          <p class="page-subtitle">All your logged habits and streaks</p>
        </div>
        <router-link to="/habits/new" class="btn btn-primary">➕ Log New</router-link>
      </div>

      <!-- Filters -->
      <div class="filters card mb-24">
        <div class="filter-row">
          <select v-model="selectedCategory" class="form-control filter-select" @change="fetchHabits(1)" id="category-filter">
            <option value="">All Categories</option>
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
          <div class="search-wrap">
            <input v-model="searchQuery" type="text" class="form-control" placeholder="🔍 Search habits..." @input="filterHabits" />
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading-center"><div class="spinner"></div><p>Loading habits...</p></div>

      <!-- Empty -->
      <div v-else-if="displayedHabits.length === 0" class="empty-state card">
        <div class="empty-icon">🌱</div>
        <h3>No habits found</h3>
        <p>{{ selectedCategory ? `No habits in ${selectedCategory} category` : 'Start logging your first habit!' }}</p>
        <router-link to="/habits/new" class="btn btn-primary mt-16">Log First Habit</router-link>
      </div>

      <!-- Habits Grid -->
      <div v-else class="habits-grid">
        <div v-for="habit in displayedHabits" :key="habit.id" class="habit-card card">
          <div class="hc-header">
            <div>
              <span class="hc-category" :class="getCatClass(habit.category)">{{ getCatIcon(habit.category) }} {{ habit.category }}</span>
            </div>
            <div class="hc-actions">
              <button class="btn btn-secondary btn-sm" @click="requestAI(habit)">🤖 AI</button>
              <button class="btn btn-danger btn-sm" @click="deleteHabit(habit)">🗑️</button>
            </div>
          </div>

          <h3 class="hc-title">{{ habit.title }}</h3>
          <p v-if="habit.description" class="hc-desc">{{ habit.description }}</p>

          <div class="hc-footer">
            <div class="streak-badge">🔥 {{ habit.streak }} day streak</div>
            <div class="hc-date">{{ formatDate(habit.logged_at) }}</div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.pages > 1" class="pagination">
        <button class="btn btn-ghost btn-sm" :disabled="pagination.page <= 1" @click="fetchHabits(pagination.page - 1)">← Prev</button>
        <span class="page-info">Page {{ pagination.page }} of {{ pagination.pages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="pagination.page >= pagination.pages" @click="fetchHabits(pagination.page + 1)">Next →</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '../services/api'

const router = useRouter()
const habits = ref([])
const loading = ref(true)
const selectedCategory = ref('')
const searchQuery = ref('')
const pagination = ref({ page: 1, limit: 12, total: 0, pages: 1 })

const categories = ['Health', 'Fitness', 'Learning', 'Mindfulness', 'Productivity', 'Social', 'Finance', 'General']

const catIcons = { Health: '💪', Fitness: '🏃', Learning: '📚', Mindfulness: '🧘', Productivity: '⚡', Social: '🤝', Finance: '💰', General: '🎯' }
const catClasses = { Health: 'badge-green', Fitness: 'badge-orange', Learning: 'badge-blue', Mindfulness: 'badge-purple', Productivity: 'badge-orange', Social: 'badge-blue', Finance: 'badge-green', General: 'badge-purple' }

function getCatIcon(cat) { return catIcons[cat] || '🎯' }
function getCatClass(cat) { return catClasses[cat] || 'badge-purple' }

const displayedHabits = computed(() => {
  if (!searchQuery.value) return habits.value
  const q = searchQuery.value.toLowerCase()
  return habits.value.filter(h => h.title.toLowerCase().includes(q) || h.description?.toLowerCase().includes(q))
})

function filterHabits() { /* reactive computed handles it */ }

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

async function fetchHabits(page = 1) {
  loading.value = true
  try {
    const params = { page, limit: 12 }
    if (selectedCategory.value) params.category = selectedCategory.value
    const { data } = await api.get('/habits', { params })
    habits.value = data.habits
    pagination.value = data.pagination
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function deleteHabit(habit) {
  if (!confirm(`Delete "${habit.title}"?`)) return
  try {
    await api.delete(`/habits/${habit.id}`)
    habits.value = habits.value.filter(h => h.id !== habit.id)
  } catch (e) {
    alert('Failed to delete habit.')
  }
}

function requestAI(habit) {
  router.push({ path: '/ai-coach', query: { habit_id: habit.id } })
}

onMounted(() => fetchHabits())
</script>

<style scoped>
.filters { padding: 16px; }
.filter-row { display: flex; gap: 12px; flex-wrap: wrap; }
.filter-select { width: 200px; flex-shrink: 0; }
.search-wrap { flex: 1; min-width: 200px; }
.habits-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-bottom: 24px; }
.habit-card { transition: var(--transition); }
.habit-card:hover { transform: translateY(-3px); }
.hc-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
.hc-actions { display: flex; gap: 6px; }
.hc-category { font-size: 0.78rem; font-weight: 700; padding: 3px 10px; border-radius: var(--radius-full); }
.hc-title { font-family: 'Space Grotesk', sans-serif; font-size: 1.05rem; font-weight: 700; margin-bottom: 6px; }
.hc-desc { color: var(--text-muted); font-size: 0.85rem; margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hc-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border); }
.hc-date { font-size: 0.78rem; color: var(--text-muted); }
.pagination { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 24px 0; }
.page-info { color: var(--text-muted); font-size: 0.88rem; }
</style>
