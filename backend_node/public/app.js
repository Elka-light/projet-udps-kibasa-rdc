const state = {
  token: localStorage.getItem('udps_token') || '',
  user: JSON.parse(localStorage.getItem('udps_user') || 'null'),
};

const refs = {
  authSection: document.getElementById('authSection'),
  appSection: document.getElementById('appSection'),
  logoutBtn: document.getElementById('logoutBtn'),
  signupForm: document.getElementById('signupForm'),
  loginForm: document.getElementById('loginForm'),
  profileBox: document.getElementById('profileBox'),
  statusBox: document.getElementById('statusBox'),
  roleBox: document.getElementById('roleBox'),
  dashboardSummary: document.getElementById('dashboardSummary'),
  pendingList: document.getElementById('pendingList'),
  structureList: document.getElementById('structureList'),
  structureForm: document.getElementById('structureForm'),
  adminPanel: document.getElementById('adminPanel'),
  toast: document.getElementById('toast'),
};

const showToast = (message, type = 'info') => {
  refs.toast.textContent = message
  refs.toast.classList.remove('hidden')
  refs.toast.style.background = type === 'error' ? '#b91c1c' : '#0f172a'
  setTimeout(() => refs.toast.classList.add('hidden'), 2600)
}

async function apiFetch(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || 'Une erreur est survenue.'
    throw new Error(message)
  }

  return payload
}

function setAuthVisible() {
  const isLogged = !!state.token && !!state.user
  refs.authSection.classList.toggle('hidden', isLogged)
  refs.appSection.classList.toggle('hidden', !isLogged)
  refs.logoutBtn.classList.toggle('hidden', !isLogged)
}

function renderProfile() {
  if (!state.user) {
    refs.profileBox.textContent = 'Aucun profil connecté.'
    refs.statusBox.textContent = '-'
    refs.roleBox.textContent = '-'
    return
  }

  refs.profileBox.innerHTML = `
    <strong>${state.user.fullName || 'Utilisateur'}</strong><br />
    <span>${state.user.email}</span><br />
    <span>${state.user.telephone || 'Sans téléphone'}</span>
  `

  const statusMap = {
    PENDING: 'warning',
    ACTIVE: 'success',
    REJECTED: 'danger',
    SUSPENDED: 'neutral',
  }

  refs.statusBox.textContent = state.user.status || 'UNKNOWN'
  refs.statusBox.className = `badge ${statusMap[state.user.status] || 'neutral'}`

  refs.roleBox.textContent = state.user.role || 'MEMBRE'
  refs.roleBox.className = `badge ${state.user.role === 'MEMBRE' ? 'neutral' : 'success'}`

  refs.adminPanel.classList.toggle('hidden', state.user.role === 'MEMBRE')
}

async function loadProfile() {
  if (!state.token) return

  try {
    const data = await apiFetch('/api/v1/account/profile')
    state.user = data.data || data
    localStorage.setItem('udps_user', JSON.stringify(state.user))
    renderProfile()
    if (state.user.role !== 'MEMBRE') {
      loadDashboard()
    }
  } catch (error) {
    console.error(error)
    logout()
  }
}

function renderSummary(summary) {
  refs.dashboardSummary.innerHTML = `
    <div class="summary-item"><strong>${summary.total}</strong><span>Total</span></div>
    <div class="summary-item"><strong>${summary.pending}</strong><span>En attente</span></div>
    <div class="summary-item"><strong>${summary.active}</strong><span>Actifs</span></div>
    <div class="summary-item"><strong>${summary.rejected}</strong><span>Rejetés</span></div>
  `
}

function renderPendingUsers(users) {
  if (!users || users.length === 0) {
    refs.pendingList.innerHTML = '<div class="muted">Aucune demande en attente.</div>'
    return
  }

  refs.pendingList.innerHTML = users
    .map(
      (user) => `
        <div class="list-item">
          <strong>${user.fullName}</strong>
          <div class="meta">${user.email}</div>
          <div class="meta">${user.role} • ${user.status}</div>
          <div class="actions">
            <button class="small" data-action="approve" data-id="${user.id}">Valider</button>
            <button class="small danger" data-action="reject" data-id="${user.id}">Rejeter</button>
          </div>
        </div>
      `
    )
    .join('')
}

function renderStructures(structures) {
  if (!structures || structures.length === 0) {
    refs.structureList.innerHTML = '<div class="muted">Aucune structure.</div>'
    return
  }

  refs.structureList.innerHTML = structures
    .map(
      (structure) => `
        <div class="list-item">
          <strong>${structure.nom}</strong>
          <div class="meta">${structure.type} • parent: ${structure.parent_id ?? 'racine'}</div>
        </div>
      `
    )
    .join('')
}

async function loadDashboard() {
  if (!state.token || !state.user || state.user.role === 'MEMBRE') return

  try {
    const data = await apiFetch('/api/v1/admin/dashboard')
    const payload = data.data || data
    renderSummary(payload.summary)
    renderPendingUsers(payload.pending)
    renderStructures(payload.structures)
  } catch (error) {
    showToast(error.message, 'error')
  }
}

async function loadStructures() {
  if (!state.token) return
  try {
    const data = await apiFetch('/api/v1/admin/structures')
    renderStructures(data.data || data)
  } catch (error) {
    showToast(error.message, 'error')
  }
}

async function handleSignup(event) {
  event.preventDefault()

  const formData = new FormData(event.target)
  const payload = Object.fromEntries(formData.entries())

  try {
    const result = await apiFetch('/api/v1/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    showToast('Demande d’adhésion envoyée avec succès.')
    event.target.reset()
    document.querySelector('[data-target="loginPanel"]').click()
    console.log(result)
  } catch (error) {
    showToast(error.message, 'error')
  }
}

async function handleLogin(event) {
  event.preventDefault()

  const formData = new FormData(event.target)
  const payload = Object.fromEntries(formData.entries())

  try {
    const result = await apiFetch('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    state.token = result.data.token
    state.user = result.data.user
    localStorage.setItem('udps_token', state.token)
    localStorage.setItem('udps_user', JSON.stringify(state.user))
    setAuthVisible()
    renderProfile()
    loadDashboard()
    event.target.reset()
    showToast('Connexion réussie.')
  } catch (error) {
    showToast(error.message, 'error')
  }
}

function logout() {
  state.token = ''
  state.user = null
  localStorage.removeItem('udps_token')
  localStorage.removeItem('udps_user')
  setAuthVisible()
  renderProfile()
  refs.dashboardSummary.innerHTML = ''
  refs.pendingList.innerHTML = ''
  refs.structureList.innerHTML = ''
}

async function handleStructureCreate(event) {
  event.preventDefault()
  if (!state.token) return

  const formData = new FormData(event.target)
  const payload = Object.fromEntries(formData.entries())

  if (payload.parentId === '') delete payload.parentId
  else payload.parentId = Number(payload.parentId)

  try {
    await apiFetch('/api/v1/admin/structures', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    event.target.reset()
    await loadDashboard()
    await loadStructures()
    showToast('Structure créée avec succès.')
  } catch (error) {
    showToast(error.message, 'error')
  }
}

async function handlePendingAction(event) {
  const button = event.target.closest('button[data-action]')
  if (!button) return

  const id = button.dataset.id
  const action = button.dataset.action
  const url = `/api/v1/admin/accounts/${id}/${action === 'approve' ? 'approve' : 'reject'}`

  const payload = {
    role: action === 'approve' ? 'MEMBRE' : 'MEMBRE',
    carteMembreNumero: action === 'approve' ? `M-${Date.now()}` : 'REJET',
    reason: action === 'approve' ? 'Validation du MVP' : 'Rejeté dans le cadre du test MVP',
  }

  try {
    if (action === 'approve') {
      await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      showToast('Compte validé.')
    } else {
      await apiFetch(url, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Demande rejetée dans le cadre du MVP' }),
      })
      showToast('Compte rejeté.')
    }

    await loadDashboard()
  } catch (error) {
    showToast(error.message, 'error')
  }
}

function bindTabs() {
  document.querySelectorAll('.tab').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((el) => el.classList.remove('active'))
      document.querySelectorAll('.tab-panel').forEach((el) => el.classList.remove('active'))
      button.classList.add('active')
      const target = document.getElementById(button.dataset.target)
      if (target) target.classList.add('active')
    })
  })
}

function bindScrollButtons() {
  document.querySelectorAll('[data-scroll-target]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.scrollTarget)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  })
}

refs.signupForm.addEventListener('submit', handleSignup)
refs.loginForm.addEventListener('submit', handleLogin)
refs.logoutBtn.addEventListener('click', logout)
refs.structureForm.addEventListener('submit', handleStructureCreate)
refs.pendingList.addEventListener('click', handlePendingAction)

bindTabs()
bindScrollButtons()
setAuthVisible()
renderProfile()
if (state.token) {
  loadProfile()
}
