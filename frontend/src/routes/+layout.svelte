<script lang="ts">
  import '../app.css'
  import { isAuth, role, logout } from '$lib/stores/auth'
  import { api } from '$lib/api'
  import { onMount } from 'svelte'

  let unread = 0

  async function loadNotifications() {
    try {
      const r = await api('/me/notifications')
      unread = r?.unread ?? 0
    } catch {}
  }

  onMount(loadNotifications)
</script>

<!-- NAV minimal dark -->
<nav class="nav">
  <div class="nav__inner">
    <a href="/" class="brand">Mini Marketplace</a>

    <div class="actions">
      {#if $isAuth}
        {#if $role === 'PROVIDER'}
          <a class="nav-btn" href="/app/prestador">Painel</a>
        {/if}
        <a class="nav-btn" href="/app/minhas-reservas">Minhas reservas</a>
        <a class="nav-btn" href="/app/notifications">
          Notificações
          {#if unread > 0}<span class="badge ml-1">{unread}</span>{/if}
        </a>
        <button class="nav-btn" on:click={logout}>Sair</button>
      {:else}
        <a class="nav-btn" href="/login">Entrar</a>
        <a class="nav-btn nav-btn--primary" href="/register">Criar conta</a>
      {/if}
    </div>
  </div>
</nav>

<!-- CONTENT -->
<div class="page">
  <slot />
</div>

<style>
  /* ---------- Paleta mínima ---------- */
  :root {
    --bg: #0f1115;           /* fundo geral */
    --panel: #0f1115cc;      /* nav translucida */
    --border: #1a1d24;       /* linhas sutis */
    --text: #e5e7eb;         /* texto principal */
    --muted: #9aa3b2;        /* texto secundário */
    --accent: #6366f1;       /* indigo suave */
    --accent-2: #7c7ff5;     /* hover do primário */
  }

  /* ---------- Nav ---------- */
  .nav {
    position: sticky; top: 0; z-index: 20;
    background: var(--panel);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
  }
  .nav__inner {
    max-width: 80rem; margin: 0 auto;
    height: 3.5rem; padding: 0 1rem;
    display: flex; align-items: center; gap: .75rem;
    color: var(--text);
  }
  .brand {
    font-weight: 600; letter-spacing: .2px;
    color: var(--text); text-decoration: none;
  }
  .actions {
    margin-left: auto;
    display: flex; align-items: center; gap: .5rem;
  }

  /* ---------- Botões da navbar (com animação) ---------- */
  .nav-btn {
    position: relative;
    display: inline-flex; align-items: center; gap: .5rem;
    padding: .5rem .8rem; border-radius: .55rem;
    color: var(--text); text-decoration: none;
    background: transparent; border: 1px solid transparent;
    transition: background .18s ease, border-color .18s ease, transform .08s ease;
    line-height: 1; font-weight: 500;
  }

  /* sublinhado deslizante */
  .nav-btn::after {
    content: "";
    position: absolute; left: .6rem; right: .6rem; bottom: .35rem;
    height: 2px; border-radius: 2px;
    background: var(--accent);
    transform-origin: left;
    transform: scaleX(0);
    opacity: .0;
    transition: transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s ease;
  }

  .nav-btn:hover,
  .nav-btn:focus-visible {
    background: rgba(255,255,255,0.03);
    border-color: var(--border);
  }

  .nav-btn:hover::after,
  .nav-btn:focus-visible::after {
    transform: scaleX(1);
    opacity: .9;
  }

  /* micro-press */
  .nav-btn:active { transform: translateY(1px); }

  /* foco acessível */
  .nav-btn:focus-visible {
    outline: 0;
    box-shadow: 0 0 0 2px rgba(99,102,241,.2);
    border-color: rgba(99,102,241,.25);
  }

  /* Primário discreto */
  .nav-btn--primary {
    background: var(--accent);
    color: white;
    border-color: transparent;
  }
  .nav-btn--primary:hover,
  .nav-btn--primary:focus-visible {
    background: var(--accent-2);
    border-color: transparent;
  }
  .nav-btn--primary::after {
    background: rgba(255,255,255,.9);
    bottom: .3rem; opacity: .0; /* fica bem sutil no botão sólido */
  }
  .nav-btn--primary:hover::after,
  .nav-btn--primary:focus-visible::after {
    opacity: .35;
    transform: scaleX(1);
  }

  /* Badge minimalista */
  .badge {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 1.25rem; height: 1.1rem; padding: 0 .4rem;
    font-size: .72rem; line-height: 1; border-radius: 999px;
    background: rgba(99,102,241,.16);
    color: #c7d2fe; border: 1px solid rgba(99,102,241,.28);
  }

  /* ---------- Página ---------- */
  .page {
    min-height: calc(100dvh - 3.5rem);
    background: var(--bg);
    color: var(--text);
  }

  /* ---------- Respeito a reduz motion ---------- */
  @media (prefers-reduced-motion: reduce) {
    .nav-btn, .nav-btn::after { transition: none; }
  }
</style>
