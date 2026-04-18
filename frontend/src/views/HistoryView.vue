<template>
  <div class="page fade-in">
    <div class="container">
      <div class="page-header">
        <h1 class="page-title">📜 AI Response History</h1>
        <p class="page-subtitle">All AI-generated advice and coaching sessions</p>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading-center"><div class="spinner"></div><p>Loading history...</p></div>

      <!-- Empty -->
      <div v-else-if="responses.length === 0" class="empty-state card">
        <div class="empty-icon">📜</div>
        <h3>No AI history yet</h3>
        <p>Visit the AI Coach to get your first piece of advice!</p>
        <router-link to="/ai-coach" class="btn btn-primary mt-16">🤖 Go to AI Coach</router-link>
      </div>

      <!-- History Cards -->
      <div v-else class="history-grid">
        <div v-for="item in responses" :key="item.id" class="card history-card">
          <div class="history-top">
            <div class="history-badges">
              <span v-if="item.habit_title" class="badge badge-purple">{{ item.habit_title }}</span>
              <span v-else class="badge badge-green">General Q&A</span>
              <span v-if="item.category" class="badge badge-blue">{{ item.category }}</span>
            </div>
            <div class="history-date">{{ formatDateTime(item.created_at) }}</div>
          </div>

          <div class="history-prompt-box">
            <div class="prompt-label">📤 Prompt</div>
            <div class="prompt-text">{{ item.prompt.length > 200 ? item.prompt.slice(0, 200) + '...' : item.prompt }}</div>
          </div>

          <div class="history-response-box">
            <div class="response-label">🤖 AI Response</div>
            <div class="response-text" :class="{ expanded: expandedIds.includes(item.id) }">
              {{ item.response }}
            </div>
            <button v-if="item.response.length > 300" class="btn btn-ghost btn-sm mt-8" @click="toggleExpand(item.id)">
              {{ expandedIds.includes(item.id) ? '▲ Collapse' : '▼ Read More' }}
            </button>
          </div>

          <div class="history-footer">
            <span class="model-badge">⚡ {{ item.model_used }}</span>
            <span class="history-id">ID #{{ item.id }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'

const responses = ref([])
const loading = ref(true)
const expandedIds = ref([])

function formatDateTime(d) {
  return new Date(d).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function toggleExpand(id) {
  const idx = expandedIds.value.indexOf(id)
  if (idx >= 0) expandedIds.value.splice(idx, 1)
  else expandedIds.value.push(id)
}

async function fetchHistory() {
  try {
    const { data } = await api.get('/ai/history?limit=50')
    responses.value = data.responses
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(fetchHistory)
</script>

<style scoped>
.history-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(500px, 1fr)); gap: 20px; }
.history-card { display: flex; flex-direction: column; gap: 16px; }
.history-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
.history-badges { display: flex; gap: 8px; flex-wrap: wrap; }
.history-date { font-size: 0.78rem; color: var(--text-muted); }
.history-prompt-box {
  background: rgba(255,255,255,0.03); border: 1px solid var(--border);
  border-radius: var(--radius-md); padding: 12px;
}
.prompt-label, .response-label { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 6px; }
.prompt-text { font-size: 0.85rem; color: var(--text-secondary); font-style: italic; line-height: 1.5; }
.history-response-box {
  background: rgba(108,99,255,0.05); border: 1px solid rgba(108,99,255,0.15);
  border-radius: var(--radius-md); padding: 14px;
  flex: 1;
}
.response-text {
  font-size: 0.88rem; line-height: 1.7; color: var(--text-primary);
  white-space: pre-wrap; max-height: 150px; overflow: hidden; transition: max-height 0.3s ease;
}
.response-text.expanded { max-height: 2000px; }
.history-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px solid var(--border); }
.model-badge { font-size: 0.75rem; color: var(--accent-primary); font-weight: 600; }
.history-id { font-size: 0.75rem; color: var(--text-muted); }
@media (max-width: 768px) { .history-grid { grid-template-columns: 1fr; } }
</style>
