import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
})

// The API may live on another site, so the login token is also kept here and
// sent as a Bearer header (cross-site cookies are blocked by some browsers).
const TOKEN_KEY = 'songana:token'
export const authToken = {
  get: () => (typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (token) => { if (token) window.localStorage.setItem(TOKEN_KEY, token) },
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
}

api.interceptors.request.use((config) => {
  const token = authToken.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use((res) => {
  if (res.data?.token) authToken.set(res.data.token)
  return res
})

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout').finally(() => authToken.clear()),
  me: () => api.get('/auth/me'),
}

export const musicApi = {
  all: () => api.get('/music'),
  albums: () => api.get('/music/albums'),
  album: (albumId) => api.get(`/music/albums/${albumId}`),
  upload: (formData, onUploadProgress) => api.post('/music/upload', formData, { onUploadProgress }),
  createAlbum: (formData) => api.post('/music/album', formData),
  setTrackPoster: (musicId, formData) => api.patch(`/music/${musicId}/poster`, formData),
  setAlbumPoster: (albumId, formData) => api.patch(`/music/albums/${albumId}/poster`, formData),
}

export default api
