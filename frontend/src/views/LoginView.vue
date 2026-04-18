<template>
  <div class="auth-page">
    <!-- Background decorations -->
    <div class="bg-orb orb-1"></div>
    <div class="bg-orb orb-2"></div>

    <div class="auth-container fade-in">
      <!-- Logo -->
      <div class="auth-logo">
        <span class="logo-icon">🧠</span>
        <h1 class="logo-title">GrowthAI</h1>
        <p class="logo-sub">Your personal discipline & growth tracker</p>
      </div>

      <div class="card auth-card">
        <h2 class="auth-heading">Welcome back</h2>
        <p class="auth-subheading">Sign in to continue your journey</p>

        <div v-if="error" class="alert alert-error mt-16">
          ⚠️ {{ error }}
        </div>
        <div v-if="success" class="alert alert-success mt-16">
          ✅ {{ success }}
        </div>

        <form @submit.prevent="handleLogin" class="mt-24">
          <div class="form-group">
            <label class="form-label" for="username">Username</label>
            <input
              id="username"
              v-model="form.username"
              type="text"
              class="form-control"
              placeholder="Enter your username"
              autocomplete="username"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              class="form-control"
              placeholder="Enter your password"
              autocomplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            id="login-btn"
            class="btn btn-primary btn-lg btn-block"
            :disabled="loading"
          >
            <span v-if="loading" class="spinner" style="width:18px;height:18px;border-width:2px;"></span>
            <span v-else>🚀 Sign In</span>
          </button>
        </form>

        <div class="auth-footer">
          Don't have an account?
          <router-link to="/register" class="auth-link">Create one free</router-link>
        </div>

        <!-- Demo credentials hint -->
        <div class="demo-hint">
          <p>🧪 Demo: <code>demo_user</code> / <code>demo123</code></p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({ username: '', password: '' })
const loading = ref(false)
const error = ref('')
const success = ref('')

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    await authStore.login(form.username, form.password)
    success.value = 'Login successful! Redirecting...'
    setTimeout(() => router.push('/dashboard'), 500)
  } catch (err) {
    error.value = err.response?.data?.error || 'Login failed. Check your credentials.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
  padding: 40px 20px; position: relative; overflow: hidden;
}
.bg-orb {
  position: absolute; border-radius: 50%;
  filter: blur(80px); pointer-events: none;
}
.orb-1 { width: 400px; height: 400px; background: rgba(108, 99, 255, 0.15); top: -100px; right: -100px; }
.orb-2 { width: 350px; height: 350px; background: rgba(0, 212, 170, 0.08); bottom: -100px; left: -100px; }
.auth-container { width: 100%; max-width: 440px; z-index: 1; }
.auth-logo { text-align: center; margin-bottom: 32px; }
.logo-icon { font-size: 3.5rem; display: block; margin-bottom: 12px; }
.logo-title {
  font-family: 'Space Grotesk', sans-serif; font-size: 2rem; font-weight: 800;
  background: var(--gradient-primary); -webkit-background-clip: text;
  -webkit-text-fill-color: transparent; background-clip: text;
}
.logo-sub { color: var(--text-muted); font-size: 0.9rem; margin-top: 6px; }
.auth-card { padding: 36px; }
.auth-heading { font-family: 'Space Grotesk', sans-serif; font-size: 1.5rem; font-weight: 700; }
.auth-subheading { color: var(--text-muted); font-size: 0.88rem; margin-top: 4px; }
.auth-footer { text-align: center; margin-top: 24px; font-size: 0.875rem; color: var(--text-muted); }
.auth-link { color: var(--accent-primary); text-decoration: none; font-weight: 600; }
.auth-link:hover { text-decoration: underline; }
.demo-hint {
  margin-top: 16px; padding: 10px 16px;
  background: rgba(108, 99, 255, 0.06); border: 1px solid rgba(108, 99, 255, 0.15);
  border-radius: var(--radius-md); text-align: center;
  font-size: 0.82rem; color: var(--text-muted);
}
.demo-hint code { color: var(--accent-primary); background: rgba(108,99,255,0.1); padding: 2px 6px; border-radius: 4px; }
</style>
