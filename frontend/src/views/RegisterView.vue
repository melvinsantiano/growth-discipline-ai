<template>
  <div class="auth-page">
    <div class="bg-orb orb-1"></div>
    <div class="bg-orb orb-2"></div>

    <div class="auth-container fade-in">
      <div class="auth-logo">
        <span class="logo-icon">🌱</span>
        <h1 class="logo-title">Start Growing</h1>
        <p class="logo-sub">Create your free account today</p>
      </div>

      <div class="card auth-card">
        <h2 class="auth-heading">Create Account</h2>
        <p class="auth-subheading">Join thousands building better habits</p>

        <div v-if="error" class="alert alert-error mt-16">⚠️ {{ error }}</div>
        <div v-if="success" class="alert alert-success mt-16">✅ {{ success }}</div>

        <form @submit.prevent="handleRegister" class="mt-24">
          <div class="form-group">
            <label class="form-label" for="reg-username">Username</label>
            <input id="reg-username" v-model="form.username" type="text" class="form-control"
              placeholder="Choose a username (3-50 chars)" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-email">Email</label>
            <input id="reg-email" v-model="form.email" type="email" class="form-control"
              placeholder="your@email.com" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-password">Password</label>
            <input id="reg-password" v-model="form.password" type="password" class="form-control"
              placeholder="Minimum 6 characters" required />
          </div>

          <button type="submit" id="register-btn" class="btn btn-primary btn-lg btn-block" :disabled="loading">
            <span v-if="loading" class="spinner" style="width:18px;height:18px;border-width:2px;"></span>
            <span v-else>🚀 Create Account</span>
          </button>
        </form>

        <div class="auth-footer">
          Already have an account?
          <router-link to="/login" class="auth-link">Sign in</router-link>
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
const form = reactive({ username: '', email: '', password: '' })
const loading = ref(false)
const error = ref('')
const success = ref('')

async function handleRegister() {
  error.value = ''
  loading.value = true
  try {
    await authStore.register(form.username, form.email, form.password)
    success.value = 'Account created! Please sign in.'
    setTimeout(() => router.push('/login'), 1500)
  } catch (err) {
    const errs = err.response?.data?.errors
    error.value = errs ? errs[0].msg : (err.response?.data?.error || 'Registration failed.')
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
.bg-orb { position: absolute; border-radius: 50%; filter: blur(80px); pointer-events: none; }
.orb-1 { width: 400px; height: 400px; background: rgba(0, 212, 170, 0.12); top: -100px; left: -100px; }
.orb-2 { width: 300px; height: 300px; background: rgba(108, 99, 255, 0.1); bottom: -80px; right: -80px; }
.auth-container { width: 100%; max-width: 440px; z-index: 1; }
.auth-logo { text-align: center; margin-bottom: 32px; }
.logo-icon { font-size: 3.5rem; display: block; margin-bottom: 12px; }
.logo-title {
  font-family: 'Space Grotesk', sans-serif; font-size: 2rem; font-weight: 800;
  background: var(--gradient-teal); -webkit-background-clip: text;
  -webkit-text-fill-color: transparent; background-clip: text;
}
.logo-sub { color: var(--text-muted); font-size: 0.9rem; margin-top: 6px; }
.auth-card { padding: 36px; }
.auth-heading { font-family: 'Space Grotesk', sans-serif; font-size: 1.5rem; font-weight: 700; }
.auth-subheading { color: var(--text-muted); font-size: 0.88rem; margin-top: 4px; }
.auth-footer { text-align: center; margin-top: 24px; font-size: 0.875rem; color: var(--text-muted); }
.auth-link { color: var(--accent-primary); text-decoration: none; font-weight: 600; }
</style>
