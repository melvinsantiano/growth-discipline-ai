<template>
  <div class="page fade-in">
    <div class="container">
      <div class="page-header flex-between">
        <div>
          <h1 class="page-title">Log a Habit ➕</h1>
          <p class="page-subtitle">Track your daily habits and build streaks</p>
        </div>
        <router-link to="/habits" class="btn btn-ghost">← Back</router-link>
      </div>

      <div class="form-wrapper">
        <div class="card">
          <div v-if="error" class="alert alert-error mb-16">⚠️ {{ error }}</div>
          <div v-if="success" class="alert alert-success mb-16">{{ success }}</div>

          <form @submit.prevent="submitHabit" id="habit-form">
            <div class="form-group">
              <label class="form-label" for="habit-title">Habit Title *</label>
              <input
                id="habit-title"
                v-model="form.title"
                type="text"
                class="form-control"
                placeholder="e.g., Morning Run, Read 30 mins, Meditate..."
                required
              />
            </div>

            <div class="form-group">
              <label class="form-label" for="habit-category">Category</label>
              <select id="habit-category" v-model="form.category" class="form-control">
                <option v-for="cat in categories" :key="cat.value" :value="cat.value">
                  {{ cat.icon }} {{ cat.label }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="habit-desc">Description (optional)</label>
              <textarea
                id="habit-desc"
                v-model="form.description"
                class="form-control"
                placeholder="Add details about this habit session..."
              ></textarea>
            </div>

            <!-- Category preview -->
            <div class="category-preview" v-if="selectedCategory">
              <span class="preview-icon">{{ selectedCategory.icon }}</span>
              <div>
                <div class="preview-label">{{ selectedCategory.label }}</div>
                <div class="preview-tip">{{ selectedCategory.tip }}</div>
              </div>
            </div>

            <button type="submit" id="submit-habit-btn" class="btn btn-primary btn-lg btn-block mt-24" :disabled="loading">
              <span v-if="loading" class="spinner" style="width:18px;height:18px;border-width:2px;"></span>
              <span v-else>✅ Log Habit</span>
            </button>
          </form>
        </div>

        <!-- Tips Card -->
        <div class="card tips-card">
          <h3 class="tips-title">💡 Habit Tips</h3>
          <ul class="tips-list">
            <li v-for="tip in tips" :key="tip">{{ tip }}</li>
          </ul>
        </div>
      </div>

      <!-- Success modal -->
      <Teleport to="body">
        <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
          <div class="modal-card fade-in">
            <div class="modal-icon">🎉</div>
            <h2>Habit Logged!</h2>
            <p class="modal-streak">🔥 Streak: <strong>{{ lastHabit?.streak }} day{{ lastHabit?.streak !== 1 ? 's' : '' }}</strong></p>
            <p class="modal-title">{{ lastHabit?.title }}</p>
            <div class="modal-actions">
              <button class="btn btn-primary" @click="getAIAdvice">🤖 Get AI Advice</button>
              <button class="btn btn-ghost" @click="closeModal">Log Another</button>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '../services/api'

const router = useRouter()
const loading = ref(false)
const error = ref('')
const success = ref('')
const showModal = ref(false)
const lastHabit = ref(null)

const categories = [
  { value: 'Health', label: 'Health', icon: '💪', tip: 'Track sleep, nutrition, medical habits' },
  { value: 'Fitness', label: 'Fitness', icon: '🏃', tip: 'Exercise, workouts, sports activities' },
  { value: 'Learning', label: 'Learning', icon: '📚', tip: 'Reading, courses, skill development' },
  { value: 'Mindfulness', label: 'Mindfulness', icon: '🧘', tip: 'Meditation, journaling, mental wellness' },
  { value: 'Productivity', label: 'Productivity', icon: '⚡', tip: 'Work habits, focus, time management' },
  { value: 'Social', label: 'Social', icon: '🤝', tip: 'Relationships, communication, networking' },
  { value: 'Finance', label: 'Finance', icon: '💰', tip: 'Savings, budgeting, investment habits' },
  { value: 'General', label: 'General', icon: '🎯', tip: 'Other personal development habits' },
]

const tips = [
  '🔁 Consistency beats perfection — show up daily',
  '⏰ Attach habits to existing routines (habit stacking)',
  '🎯 Start small — 2 minutes is better than 0',
  '📊 Tracking creates accountability',
  '🔥 Never break a streak twice in a row',
]

const form = reactive({ title: '', category: 'General', description: '' })

const selectedCategory = computed(() => categories.find(c => c.value === form.category))

async function submitHabit() {
  error.value = ''
  loading.value = true
  try {
    const { data } = await api.post('/habits', form)
    lastHabit.value = data.habit
    showModal.value = true
    form.title = ''
    form.description = ''
    form.category = 'General'
  } catch (err) {
    const msg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg
    error.value = msg || 'Failed to log habit. Please try again.'
  } finally {
    loading.value = false
  }
}

function closeModal() {
  showModal.value = false
  lastHabit.value = null
}

function getAIAdvice() {
  const id = lastHabit.value?.id
  closeModal()
  if (id) router.push({ path: '/ai-coach', query: { habit_id: id } })
}
</script>

<style scoped>
.form-wrapper { display: grid; grid-template-columns: 1fr 320px; gap: 24px; }
.category-preview {
  display: flex; align-items: center; gap: 14px;
  padding: 14px; background: rgba(108,99,255,0.06);
  border: 1px solid rgba(108,99,255,0.15); border-radius: var(--radius-md);
  margin-top: 8px;
}
.preview-icon { font-size: 2rem; }
.preview-label { font-weight: 700; font-size: 0.9rem; }
.preview-tip { color: var(--text-muted); font-size: 0.8rem; margin-top: 2px; }
.tips-card { height: fit-content; }
.tips-title { font-family: 'Space Grotesk', sans-serif; font-weight: 700; margin-bottom: 16px; }
.tips-list { list-style: none; display: flex; flex-direction: column; gap: 10px; }
.tips-list li { font-size: 0.85rem; color: var(--text-secondary); padding: 8px; background: rgba(255,255,255,0.03); border-radius: var(--radius-sm); }
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(6px);
  display: flex; align-items: center; justify-content: center; z-index: 999; padding: 20px;
}
.modal-card {
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: var(--radius-xl); padding: 40px; text-align: center;
  max-width: 400px; width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,0.5);
}
.modal-icon { font-size: 3rem; margin-bottom: 16px; animation: pulse-glow 2s infinite; }
.modal-streak { font-size: 1.3rem; margin: 12px 0; color: var(--accent-orange); }
.modal-title { color: var(--text-muted); font-size: 0.9rem; margin-bottom: 24px; }
.modal-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
@media (max-width: 900px) { .form-wrapper { grid-template-columns: 1fr; } }
</style>
