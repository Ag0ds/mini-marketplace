<script lang="ts">
  import { api } from '$lib/api'
  import { onMount } from 'svelte'
  let items: any[] = []
  let unread = 0
  async function load(){ const r = await api('/me/notifications'); items = r.items; unread = r.unread }
  async function mark(id: string){ await api(`/me/notifications/${id}/read`, { method:'POST' }); await load() }
  onMount(load)
</script>

<div class="max-w-3xl mx-auto p-4 space-y-3">
  <h1 class="text-2xl font-bold">Notificações <span class="badge ml-2">{unread} não lidas</span></h1>
  {#each items as n}
    <div class="card flex items-center justify-between">
      <div>
        <div class="font-semibold">{n.type}</div>
        <pre class="text-xs text-gray-600 whitespace-pre-wrap">{JSON.stringify(n.payload, null, 2)}</pre>
      </div>
      {#if !n.readAt}
        <button class="btn" on:click={() => mark(n.id)}>Marcar como lida</button>
      {/if}
    </div>
  {/each}
</div>
