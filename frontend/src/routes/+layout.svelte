<script lang="ts">
  import '../app.css'
  import { isAuth, role, logout } from '$lib/stores/auth'
  import { api } from '$lib/api'
  import { onMount } from 'svelte'
  let unread = 0
  async function loadNotifications() {
    try { const r = await api('/me/notifications'); unread = r.unread ?? 0 } catch {}
  }
  onMount(loadNotifications)
</script>

<nav class="border-b bg-white sticky top-0 z-10">
  <div class="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
    <a href="/" class="font-bold">Mini Marketplace</a>
    <div class="ml-auto flex items-center gap-3">
      {#if $isAuth}
        {#if $role === 'PROVIDER'}<a class="btn" href="/app/prestador">Painel</a>{/if}
        <a class="btn" href="/app/minhas-reservas">Minhas reservas</a>
        <a class="btn" href="/app/notifications">Notificações {#if unread>0}<span class="badge ml-1">{unread}</span>{/if}</a>
        <button class="btn" on:click={logout}>Sair</button>
      {:else}
        <a class="btn" href="/login">Entrar</a>
        <a class="btn btn-primary" href="/register">Criar conta</a>
      {/if}
    </div>
  </div>
</nav>

<slot />
