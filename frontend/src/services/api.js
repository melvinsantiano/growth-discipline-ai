import axios from 'axios'

const api = axios.create({
  baseURL: 'https://growth-backend-t98p.onrender.com/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// Response interceptor - handle auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
