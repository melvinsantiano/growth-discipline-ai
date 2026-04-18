<template>
  <div class="page fade-in">
    <div class="container">
      <div class="page-header">
        <h1 class="page-title">🤖 AI Coach</h1>
        <p class="page-subtitle">Get personalized advice powered by Llama 3 via Groq AI</p>
      </div>

      <div class="ai-layout">
        <!-- Left Panel -->
        <div class="ai-left">
          <!-- Habit Advice -->
          <div class="card">
            <h2 class="section-title mb-16">🎯 Habit AI Advisor</h2>
            <p class="section-desc">Select a habit to get targeted AI coaching</p>

            <div class="form-group mt-16">
              <label class="form-label" for="select-habit">Choose Habit</label>
              <select id="select-habit" v-model="selectedHabitId" class="form-control">
                <option value="">-- Select a habit --</option>
                <option v-for="h in habits" :key="h.id" :value="h.id">
                  {{ h.title }} ({{ h.category }}) 🔥{{ h.streak }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="extra-context">Additional Context (optional)</label>
              <textarea id="extra-context" v-model="additionalContext" class="form-control"
                placeholder="Anything specific you want advice on..."></textarea>
            </div>

            <div v-if="habitError" class="alert alert-error mb-16">⚠️ {{ habitError }}</div>

            <button
              id="get-habit-advice-btn"
              class="btn btn-primary btn-block"
              @click="getHabitAdvice"
              :disabled="!selectedHabitId || habitLoading"
            >
              <span v-if="habitLoading" class="spinner" style="width:16px;height:16px;border-width:2px;"></span>
              <span v-else>✨ Get AI Advice</span>
            </button>

            <!-- AI Response -->
            <div v-if="habitAdvice" class="ai-response-box mt-24">
              <div class="ai-response-header">
                <span>🤖 AI Coach</span>
                <span class="badge badge-purple">{{ habitAdvice.meta?.model }}</span>
              </div>
              <div class="ai-content">{{ habitAdvice.advice }}</div>
              <div class="ai-response-meta">
                Generated at {{ formatTime(habitAdvice.meta?.generated_at) }}
              </div>
            </div>
          </div>

          <!-- General Question -->
          <div class="card mt-24">
            <h2 class="section-title mb-16">💬 Ask Anything</h2>
            <p class="section-desc">General questions about habits, productivity, and personal growth</p>

            <div class="form-group mt-16">
              <label class="form-label" for="general-question">Your Question</label>
              <textarea
                id="general-question"
                v-model="generalQuestion"
                class="form-control"
                placeholder="e.g., How do I build a consistent morning routine? What's the best way to overcome procrastination?"
              ></textarea>
            </div>

            <div v-if="generalError" class="alert alert-error mb-16">⚠️ {{ generalError }}</div>

            <button
              id="ask-ai-btn"
              class="btn btn-secondary btn-block"
              @click="askGeneral"
              :disabled="!generalQuestion.trim() || generalLoading"
            >
              <span v-if="generalLoading" class="spinner" style="width:16px;height:16px;border-width:2px;"></span>
              <span v-else>💬 Ask AI Coach</span>
            </button>

            <div v-if="generalAnswer" class="ai-response-box mt-24">
              <div class="ai-response-header">
                <span>🤖 AI Coach</span>
                <span class="badge badge-green">General</span>
              </div>
              <div class="ai-content">{{ generalAnswer.answer }}</div>
            </div>
          </div>
        </div>

        <!-- Right Panel: History -->
        <div class="ai-right">
          <div class="card ai-history-card">
            <div class="flex-between mb-16">
              <h2 class="section-title">📜 AI History</h2>
              <button class="btn btn-ghost btn-sm" @click="fetchHistory">↻ Refresh</button>
            </div>

            <div v-if="historyLoading" class="loading-center" style="padding:30px;">
              <div class="spinner"></div>
            </div>

            <div v-else-if="history.length === 0" class="empty-state" style="padding:30px;">
              <div class="empty-icon">🤖</div>
              <h3>No AI history yet</h3>
              <p>Start by getting advice on a habit!</p>
            </div>

            <div v-else class="history-list">
              <div v-for="item in history" :key="item.id" class="history-item">
                <div class="history-header">
                  <span class="badge badge-purple" v-if="item.habit_title">{{ item.habit_title }}</span>
                  <span class="badge badge-green" v-else>General</span>
                  <span class="history-date">{{ formatTime(item.created_at) }}</span>
                </div>
                <div class="history-prompt">{{ truncate(item.prompt, 80) }}</div>
                <div class="history-response">{{ truncate(item.response, 150) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '../services/api'

const route = useRoute()

const habits = ref([])
const selectedHabitId = ref('')
const additionalContext = ref('')
const habitAdvice = ref(null)
const habitLoading = ref(false)
const habitError = ref('')

const generalQuestion = ref('')
const generalAnswer = ref(null)
const generalLoading = ref(false)
const generalError = ref('')

const history = ref([])
const historyLoading = ref(false)

function formatTime(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

async function fetchHabits() {
  try {
    const { data } = await api.get('/habits?limit=50')
    habits.value = data.habits
  } catch (e) { console.error(e) }
}

async function getHabitAdvice() {
  habitError.value = ''
  habitLoading.value = true
  try {
    const { data } = await api.post('/ai/advice', {
      habit_id: parseInt(selectedHabitId.value),
      additional_context: additionalContext.value || undefined
    })
    habitAdvice.value = data
    fetchHistory()
  } catch (err) {
    habitError.value = err.response?.data?.error || 'Failed to get AI advice. Check your API key.'
  } finally {
    habitLoading.value = false
  }
}

async function askGeneral() {
  generalError.value = ''
  generalLoading.value = true
  try {
    const { data } = await api.post('/ai/general', { question: generalQuestion.value })
    generalAnswer.value = data
    fetchHistory()
  } catch (err) {
    generalError.value = err.response?.data?.error || 'Failed to get AI response.'
  } finally {
    generalLoading.value = false
  }
}

async function fetchHistory() {
  historyLoading.value = true
  try {
    const { data } = await api.get('/ai/history?limit=15')
    history.value = data.responses
  } catch (e) { console.error(e) } finally {
    historyLoading.value = false
  }
}

onMounted(() => {
  fetchHabits()
  fetchHistory()
  // Pre-select from query param (from NewHabit modal)
  if (route.query.habit_id) {
    selectedHabitId.value = route.query.habit_id
  }
})
</script>

<style scoped>
.ai-layout { display: grid; grid-template-columns: 1fr 340px; gap: 24px; }
.section-title { font-family: 'Space Grotesk', sans-serif; font-size: 1rem; font-weight: 700; }
.section-desc { color: var(--text-muted); font-size: 0.85rem; }
.ai-response-box {
  background: rgba(108,99,255,0.05); border: 1px solid rgba(108,99,255,0.2);
  border-radius: var(--radius-lg); padding: 20px;
  animation: fadeIn 0.4s ease;
}
.ai-response-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; font-weight: 700; font-size: 0.9rem; }
.ai-response-meta { margin-top: 12px; font-size: 0.75rem; color: var(--text-muted); text-align: right; }
.ai-history-card { position: sticky; top: 80px; max-height: calc(100vh - 120px); overflow-y: auto; }
.history-list { display: flex; flex-direction: column; gap: 12px; }
.history-item {
  padding: 12px; background: rgba(255,255,255,0.03);
  border: 1px solid var(--border); border-radius: var(--radius-md);
  transition: var(--transition);
}
.history-item:hover { border-color: var(--border-hover); }
.history-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.history-date { font-size: 0.72rem; color: var(--text-muted); }
.history-prompt { font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 6px; font-style: italic; }
.history-response { font-size: 0.82rem; color: var(--text-muted); line-height: 1.5; }
@media (max-width: 1024px) { .ai-layout { grid-template-columns: 1fr; } .ai-history-card { position: static; max-height: none; } }
</style>
